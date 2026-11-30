import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LedgerStore } from './store.js';
import { parseVoiceUtterance } from './parser.js';

function createTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voicebook-test-'));
  const filePath = path.join(dir, 'ledger.json');
  return new LedgerStore(filePath);
}

test('English mode (en-IN): parses English credit, Tanglish, and replies strictly in English', async () => {
  const store = createTempStore();
  const { customers } = store.getState();

  const credit = await parseVoiceUtterance({
    transcript: 'Ramesh Sharma took 2 kg rice and 1 packet biscuit 150 rupees credit',
    confidence: 0.94,
    noiseLevel: 0.15,
    preferredLang: 'en-IN',
    customers,
  });
  assert.equal(credit.status, 'ready');
  assert.equal(credit.intent, 'credit');
  assert.equal(credit.customer.name, 'Ramesh Sharma');
  assert.equal(credit.amount, 150);
  assert.deepEqual(credit.items, ['2 kg rice', '1 packet biscuit']);

  const missing = await parseVoiceUtterance({
    transcript: 'unknown phrase',
    confidence: 0.94,
    noiseLevel: 0.15,
    preferredLang: 'en-IN',
    customers,
  });
  assert.equal(missing.status, 'needs_customer');
  assert.equal(/[\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]/.test(missing.spokenReply), false);
});

test('Tamil mode (ta-IN): parses Tamil script, inflected names, and new Tamil customer names', async () => {
  const store = createTempStore();
  const { customers } = store.getState();

  const credit = await parseVoiceUtterance({
    transcript: 'ரமேஷ் சர்மா 2 கிலோ அரிசி 150 ரூபாய் கடன் எழுது',
    confidence: 0.95,
    noiseLevel: 0.12,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(credit.status, 'ready');
  assert.equal(credit.intent, 'credit');
  assert.equal(credit.customer.name, 'Ramesh Sharma');
  assert.equal(credit.amount, 150);
  assert.deepEqual(credit.items, ['2 kg rice']);

  const payment = await parseVoiceUtterance({
    transcript: 'லட்சுமி அம்மா 200 ரூபாய் கொடுத்தாங்க',
    confidence: 0.95,
    noiseLevel: 0.12,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(payment.status, 'ready');
  assert.equal(payment.intent, 'payment');
  assert.equal(payment.customer.name, 'Lakshmi Amma');
  assert.equal(payment.amount, 200);

  const inflected = await parseVoiceUtterance({
    transcript: 'ரமேஷ் சர்மாவுக்கு 150 ருபீஸ் சென்ட் பண்ணனும்',
    confidence: 0.94,
    noiseLevel: 0.14,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(inflected.status, 'ready');
  assert.equal(inflected.intent, 'credit');
  assert.equal(inflected.customer.name, 'Ramesh Sharma');
  assert.equal(inflected.amount, 150);

  const newTamilCust = await parseVoiceUtterance({
    transcript: 'கார்த்திக் 200 ரூபாய் கடன்',
    confidence: 0.94,
    noiseLevel: 0.14,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(newTamilCust.status, 'ready');
  assert.equal(newTamilCust.newCustomerName, 'கார்த்திக்');
  assert.equal(newTamilCust.amount, 200);
});

test('Tamil mode (ta-IN): all prompts, disambiguation, noise, and greetings stay strictly in Tamil', async () => {
  const store = createTempStore();
  const { customers } = store.getState();

  const dup = await parseVoiceUtterance({
    transcript: 'ரமேஷ் 140 ரூபாய் கடன்',
    confidence: 0.94,
    noiseLevel: 0.15,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(dup.status, 'needs_disambiguation');
  assert.match(dup.spokenReply, /[\u0B80-\u0BFF]/);

  const noisy = await parseVoiceUtterance({
    transcript: 'சுரேஷ் 250',
    confidence: 0.45,
    noiseLevel: 0.85,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(noisy.status, 'low_confidence');
  assert.match(noisy.spokenReply, /[\u0B80-\u0BFF]/);

  const greet = await parseVoiceUtterance({
    transcript: 'hello',
    confidence: 0.95,
    noiseLevel: 0.1,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(greet.status, 'ready');
  assert.equal(greet.intent, 'greeting');

  const missingAmt = await parseVoiceUtterance({
    transcript: 'லட்சுமி அம்மா கடன்',
    confidence: 0.94,
    noiseLevel: 0.12,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(missingAmt.status, 'needs_amount');
  assert.match(missingAmt.spokenReply, /[\u0B80-\u0BFF]/);
});

test('Hindi mode (hi-IN): parses Devanagari and replies strictly in Hindi', async () => {
  const store = createTempStore();
  const { customers } = store.getState();

  const parsed = await parseVoiceUtterance({
    transcript: 'रमेश शर्मा को 2 किलो चावल डेढ़ सौ रुपये उधार लिख दो',
    confidence: 0.94,
    noiseLevel: 0.14,
    preferredLang: 'hi-IN',
    customers,
  });
  assert.equal(parsed.status, 'ready');
  assert.equal(parsed.intent, 'credit');
  assert.equal(parsed.customer.name, 'Ramesh Sharma');
  assert.equal(parsed.amount, 150);

  const missing = await parseVoiceUtterance({
    transcript: 'कुछ समझ नहीं',
    confidence: 0.94,
    noiseLevel: 0.14,
    preferredLang: 'hi-IN',
    customers,
  });
  assert.equal(missing.status, 'needs_customer');
  assert.match(missing.spokenReply, /[\u0900-\u097F]/);
});

test('Kannada mode (kn-IN): parses Kannada and replies strictly in Kannada', async () => {
  const store = createTempStore();
  const { customers } = store.getState();

  const parsed = await parseVoiceUtterance({
    transcript: 'ರಮೇಶ್ ಶರ್ಮಾ 2 ಕೆಜಿ ಅಕ್ಕಿ 150 ರೂಪಾಯಿ ಸಾಲ',
    confidence: 0.94,
    noiseLevel: 0.14,
    preferredLang: 'kn-IN',
    customers,
  });
  assert.equal(parsed.status, 'ready');
  assert.equal(parsed.intent, 'credit');
  assert.equal(parsed.customer.name, 'Ramesh Sharma');
  assert.equal(parsed.amount, 150);

  const noisy = await parseVoiceUtterance({
    transcript: 'ಸುರೇಶ್',
    confidence: 0.4,
    noiseLevel: 0.9,
    preferredLang: 'kn-IN',
    customers,
  });
  assert.equal(noisy.status, 'low_confidence');
  assert.match(noisy.spokenReply, /[\u0C80-\u0CFF]/);
});

test('Tanglish payment & store ledger updates, edits, and undoes accurately', async () => {
  const store = createTempStore();
  const { customers } = store.getState();

  const payment = await parseVoiceUtterance({
    transcript: 'Lakshmi Amma 200 rupees balance kuduthanga',
    confidence: 0.91,
    noiseLevel: 0.2,
    preferredLang: 'ta-IN',
    customers,
  });
  assert.equal(payment.status, 'ready');
  assert.equal(payment.intent, 'payment');
  assert.equal(payment.customer.name, 'Lakshmi Amma');
  assert.equal(payment.amount, 200);

  const before = store.getState().customers.find((c) => c.id === 'cust-ramesh-sharma').balance;
  const added = store.addTransaction({
    customerId: 'cust-ramesh-sharma',
    type: 'credit',
    amount: 140,
    items: ['2 kg rice'],
  });
  assert.equal(added.customer.balance, before + 140);

  const edited = store.editLastTransaction(180);
  assert.equal(edited.customer.balance, before + 180);

  const undone = store.undoLastTransaction();
  assert.equal(undone.customer.balance, before);
});
