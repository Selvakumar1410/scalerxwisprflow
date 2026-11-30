import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { LedgerStore } from './store.js';
import { hasConfiguredGeminiKey, parseVoiceUtterance } from './parser.js';
import { getMsg, normalizeLang } from './i18n.js';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
const store = new LedgerStore();

app.use(cors());
app.use(express.json());

function buildWhatsAppMessage(customer, selectedLang = 'en-IN') {
  const lang = selectedLang !== 'en-IN' ? selectedLang : (customer.preferredLang || 'en-IN');
  if (lang === 'ta-IN') {
    return `Vanakkam ${customer.name}, ungal kadai balance ₹${customer.balance} ullathu. Mudiyum pothu UPI allathu cash-il anuppavum. Nandri! - VoiceBook`;
  }
  if (lang === 'hi-IN') {
    return `Namaste ${customer.name}, aapka shop balance ₹${customer.balance} hai. Suvidha anusar UPI ya cash jama kar dein. Dhanyavaad! - VoiceBook`;
  }
  return `Hello ${customer.name}, friendly reminder that your store balance is ₹${customer.balance}. Kindly settle via UPI or cash at your convenience. Thank you! - VoiceBook`;
}

app.get('/api/health', (_req, res) => {
  const keyConfigured = hasConfiguredGeminiKey();
  res.json({
    ok: true,
    parserMode: keyConfigured ? 'hybrid-gemini' : 'local-keyless',
    keyStatus: keyConfigured ? 'configured' : 'key not set',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/ledger', (_req, res) => {
  res.json(store.getState());
});

app.post('/api/customers', (req, res) => {
  const { name, label, phone, preferredLang } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Customer name is required.' });
  }
  const customer = store.addCustomer({ name, label, phone, preferredLang });
  return res.status(201).json({ customer, ...store.getState() });
});

app.post('/api/voice/process', async (req, res) => {
  try {
    const {
      transcript = '',
      confidence = 0.92,
      noiseLevel = 0.2,
      preferredLang = 'en-IN',
      pendingContext = null,
      syncStatus = 'synced',
    } = req.body || {};

    const lang = normalizeLang(preferredLang);
    const state = store.getState();
    const parsed = await parseVoiceUtterance({
      transcript,
      confidence,
      noiseLevel,
      preferredLang: lang,
      customers: state.customers,
      pendingContext,
    });

    if (parsed.status !== 'ready') {
      return res.json({
        ...parsed,
        speechLang: lang,
      });
    }

    if (parsed.intent === 'greeting') {
      return res.json({
        status: 'info',
        intent: 'greeting',
        spokenReply: getMsg(lang, 'greeting'),
        speechLang: lang,
        ...state,
      });
    }

    if (parsed.intent === 'undo') {
      const undone = store.undoLastTransaction();
      if (!undone) {
        return res.json({
          status: 'info',
          intent: 'undo',
          spokenReply: getMsg(lang, 'nothingToUndo'),
          speechLang: lang,
          ...store.getState(),
        });
      }
      return res.json({
        status: 'executed',
        intent: 'undo',
        undoneTransaction: undone.undoneTransaction,
        customer: undone.customer,
        spokenReply: getMsg(lang, 'undone', {
          customerName: undone.undoneTransaction.customerName,
          amount: undone.undoneTransaction.amount,
        }),
        speechLang: lang,
        ...store.getState(),
      });
    }

    if (parsed.intent === 'edit_last') {
      const edited = store.editLastTransaction(parsed.amount);
      if (!edited) {
        return res.json({
          status: 'info',
          intent: 'edit_last',
          spokenReply: getMsg(lang, 'nothingToEdit'),
          speechLang: lang,
          ...store.getState(),
        });
      }
      return res.json({
        status: 'executed',
        intent: 'edit_last',
        transaction: edited.transaction,
        customer: edited.customer,
        spokenReply: getMsg(lang, 'edited', {
          customerName: edited.transaction.customerName,
          amount: edited.transaction.amount,
          balance: edited.customer?.balance ?? 0,
        }),
        speechLang: lang,
        ...store.getState(),
      });
    }

    if (parsed.intent === 'summary') {
      const s = state.summary;
      const topText = getMsg(lang, 'topBalancesPrefix', s.topDebtors);
      return res.json({
        status: 'executed',
        intent: 'summary',
        summary: s,
        spokenReply: getMsg(lang, 'summary', {
          todayCredit: s.todayCredit,
          todayCash: s.todayCash,
          totalPendingUdhaar: s.totalPendingUdhaar,
          topText,
        }),
        speechLang: lang,
        ...state,
      });
    }

    if (parsed.intent === 'reminders') {
      const threshold = parsed.threshold ?? 500;
      const targets = state.customers
        .filter((c) => c.balance >= threshold)
        .map((c) => {
          const message = buildWhatsAppMessage(c, lang);
          const phoneDigits = (c.phone || '').replace(/\D/g, '');
          const waUrl = phoneDigits
            ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`
            : `https://wa.me/?text=${encodeURIComponent(message)}`;
          return {
            id: c.id,
            name: c.name,
            balance: c.balance,
            preferredLang: c.preferredLang,
            message,
            waUrl,
          };
        });

      return res.json({
        status: 'executed',
        intent: 'reminders',
        threshold,
        reminders: targets,
        spokenReply: getMsg(lang, 'remindersReady', {
          count: targets.length,
          threshold,
          names: targets.map((t) => t.name).join(', '),
        }),
        speechLang: lang,
        ...state,
      });
    }

    const result = store.addTransaction({
      customerId: parsed.customer?.id,
      newCustomerName: parsed.newCustomerName,
      type: parsed.intent === 'payment' ? 'payment' : 'credit',
      amount: parsed.amount,
      items: parsed.items,
      rawTranscript: transcript,
      detectedLang: parsed.detectedLang,
      confidence,
      syncStatus,
    });

    const msgKey = parsed.intent === 'payment' ? 'paymentRecorded' : 'creditAdded';
    return res.json({
      status: 'executed',
      intent: parsed.intent,
      parserUsed: parsed.parserUsed,
      transaction: result.transaction,
      customer: result.customer,
      spokenReply: getMsg(lang, msgKey, {
        customerName: result.customer.name,
        amount: result.transaction.amount,
        balance: result.customer.balance,
      }),
      speechLang: lang,
      ...store.getState(),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Voice processing failed.' });
  }
});

app.post('/api/transactions/undo', (req, res) => {
  const lang = normalizeLang(req.body?.preferredLang);
  const undone = store.undoLastTransaction();
  if (!undone) {
    return res.status(404).json({ error: getMsg(lang, 'nothingToUndo') });
  }
  return res.json({
    status: 'executed',
    intent: 'undo',
    undoneTransaction: undone.undoneTransaction,
    spokenReply: getMsg(lang, 'undone', {
      customerName: undone.undoneTransaction.customerName,
      amount: undone.undoneTransaction.amount,
    }),
    speechLang: lang,
    ...store.getState(),
  });
});

app.post('/api/transactions/edit-last', (req, res) => {
  const { amount, preferredLang } = req.body || {};
  const lang = normalizeLang(preferredLang);
  const edited = store.editLastTransaction(amount);
  if (!edited) {
    return res.status(404).json({ error: getMsg(lang, 'nothingToEdit') });
  }
  return res.json({
    status: 'executed',
    intent: 'edit_last',
    transaction: edited.transaction,
    customer: edited.customer,
    spokenReply: getMsg(lang, 'edited', {
      customerName: edited.transaction.customerName,
      amount: edited.transaction.amount,
      balance: edited.customer?.balance ?? 0,
    }),
    speechLang: lang,
    ...store.getState(),
  });
});

app.post('/api/demo/reset', (req, res) => {
  const lang = normalizeLang(req.body?.preferredLang);
  const reset = store.resetDemo();
  return res.json({
    status: 'executed',
    spokenReply: getMsg(lang, 'resetDone'),
    speechLang: lang,
    ...reset,
  });
});

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  const keyStatus = hasConfiguredGeminiKey() ? 'configured' : 'key not set';
  console.log(`VoiceBook server running on http://localhost:${PORT} (AI key: ${keyStatus})`);
});
