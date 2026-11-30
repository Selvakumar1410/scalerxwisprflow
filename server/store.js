import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DATA_PATH = path.resolve(process.cwd(), 'data', 'ledger.json');

/**
 * Generates realistic pre-seeded Indian kirana shop data so the demo
 * works immediately on first boot (including duplicate "Ramesh" accounts
 * for disambiguation and overdue balances for WhatsApp reminders).
 */
export function createSeedData() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60_000).toISOString();

  const customers = [
    {
      id: 'cust-ramesh-sharma',
      name: 'Ramesh Sharma',
      label: 'Neighborhood Regular · Lane 2',
      phone: '919876543210',
      preferredLang: 'en-IN',
      balance: 400,
      updatedAt: minsAgo(42),
    },
    {
      id: 'cust-ramesh-auto',
      name: 'Ramesh Auto',
      label: 'Auto Stand · Corner',
      phone: '919811223344',
      preferredLang: 'en-IN',
      balance: 680,
      updatedAt: minsAgo(110),
    },
    {
      id: 'cust-lakshmi',
      name: 'Lakshmi Amma',
      label: 'Block B · Flat 4',
      phone: '919840112233',
      preferredLang: 'ta-IN',
      balance: 320,
      updatedAt: minsAgo(85),
    },
    {
      id: 'cust-suresh',
      name: 'Suresh Tea Stall',
      label: 'Tea Stall · Main Road',
      phone: '919765432109',
      preferredLang: 'en-IN',
      balance: 890,
      updatedAt: minsAgo(25),
    },
    {
      id: 'cust-abdul',
      name: 'Abdul Tailors',
      label: 'Tailor Shop · Market',
      phone: '919820998877',
      preferredLang: 'en-IN',
      balance: 540,
      updatedAt: minsAgo(180),
    },
    {
      id: 'cust-priya',
      name: 'Priya Hostel',
      label: 'PG Mess · 3rd Cross',
      phone: '919900112233',
      preferredLang: 'en-IN',
      balance: 150,
      updatedAt: minsAgo(210),
    },
  ];

  const transactions = [
    {
      id: 'tx-seed-1',
      customerId: 'cust-suresh',
      customerName: 'Suresh Tea Stall',
      type: 'credit',
      amount: 240,
      items: ['4 L milk', '2 kg sugar'],
      rawTranscript: 'Suresh Tea Stall took 4 litre milk and 2 kg sugar, 240 rupees credit',
      detectedLang: 'Indian English',
      confidence: 0.94,
      syncStatus: 'synced',
      balanceAfter: 890,
      createdAt: minsAgo(25),
    },
    {
      id: 'tx-seed-2',
      customerId: 'cust-ramesh-sharma',
      customerName: 'Ramesh Sharma',
      type: 'credit',
      amount: 150,
      items: ['5 kg flour'],
      rawTranscript: 'Ramesh Sharma 5 kg flour 150 rupees credit',
      detectedLang: 'Indian English',
      confidence: 0.92,
      syncStatus: 'synced',
      balanceAfter: 400,
      createdAt: minsAgo(42),
    },
    {
      id: 'tx-seed-3',
      customerId: 'cust-lakshmi',
      customerName: 'Lakshmi Amma',
      type: 'payment',
      amount: 200,
      items: [],
      rawTranscript: 'Lakshmi Amma paid 200 rupees cash',
      detectedLang: 'Indian English',
      confidence: 0.96,
      syncStatus: 'synced',
      balanceAfter: 320,
      createdAt: minsAgo(85),
    },
    {
      id: 'tx-seed-4',
      customerId: 'cust-ramesh-auto',
      customerName: 'Ramesh Auto',
      type: 'credit',
      amount: 180,
      items: ['1 L cooking oil', '1 packet biscuit'],
      rawTranscript: 'Ramesh Auto 1 litre cooking oil and biscuit 180 rupees credit',
      detectedLang: 'Indian English',
      confidence: 0.91,
      syncStatus: 'synced',
      balanceAfter: 680,
      createdAt: minsAgo(110),
    },
  ];

  return { customers, transactions };
}

/**
 * Atomic JSON-backed ledger store. Requires zero native dependencies so
 * `docker compose up` and local runs work identically across OSes.
 */
export class LedgerStore {
  constructor(filePath = DEFAULT_DATA_PATH) {
    this.filePath = filePath;
    this.ensureInitialized();
  }

  ensureInitialized() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      this.writeData(createSeedData());
    }
  }

  readData() {
    this.ensureInitialized();
    const raw = fs.readFileSync(this.filePath, 'utf8');
    return JSON.parse(raw);
  }

  writeData(data) {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  computeSummary(data) {
    const todayKey = new Date().toISOString().slice(0, 10);
    let todayCredit = 0;
    let todayCash = 0;

    for (const tx of data.transactions) {
      if ((tx.createdAt || '').slice(0, 10) === todayKey) {
        if (tx.type === 'credit') todayCredit += tx.amount;
        if (tx.type === 'payment') todayCash += tx.amount;
      }
    }

    const sortedDebtors = [...data.customers]
      .filter((c) => c.balance > 0)
      .sort((a, b) => b.balance - a.balance);

    const totalPendingUdhaar = data.customers.reduce(
      (sum, c) => sum + Math.max(0, c.balance),
      0
    );

    return {
      todayCredit,
      todayCash,
      totalPendingUdhaar,
      customerCount: data.customers.length,
      transactionCount: data.transactions.length,
      topDebtors: sortedDebtors.slice(0, 3).map((c) => ({
        id: c.id,
        name: c.name,
        balance: c.balance,
      })),
    };
  }

  getState() {
    const data = this.readData();
    return {
      customers: data.customers,
      transactions: data.transactions,
      summary: this.computeSummary(data),
    };
  }

  addTransaction({
    customerId,
    newCustomerName,
    type,
    amount,
    items = [],
    rawTranscript = '',
    detectedLang = 'Hinglish',
    confidence = 0.9,
    syncStatus = 'synced',
  }) {
    const data = this.readData();
    const numericAmount = Math.round(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error('Transaction amount must be a positive number.');
    }

    let customer = customerId
      ? data.customers.find((c) => c.id === customerId)
      : null;

    if (!customer && newCustomerName) {
      const cleanName = newCustomerName.trim();
      customer = {
        id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        label: 'Walk-in Customer',
        phone: '',
        preferredLang: 'hi-IN',
        balance: 0,
        updatedAt: new Date().toISOString(),
      };
      data.customers.unshift(customer);
    }

    if (!customer) {
      throw new Error('Customer not found.');
    }

    const delta = type === 'payment' ? -numericAmount : numericAmount;
    customer.balance = Math.max(0, customer.balance + delta);
    customer.updatedAt = new Date().toISOString();

    const tx = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerId: customer.id,
      customerName: customer.name,
      type,
      amount: numericAmount,
      items,
      rawTranscript,
      detectedLang,
      confidence,
      syncStatus,
      balanceAfter: customer.balance,
      createdAt: new Date().toISOString(),
    };

    data.transactions.unshift(tx);
    this.writeData(data);

    return {
      transaction: tx,
      customer,
      summary: this.computeSummary(data),
    };
  }

  editLastTransaction(newAmount) {
    const data = this.readData();
    const latest = data.transactions[0];
    if (!latest) {
      return null;
    }

    const numericAmount = Math.round(Number(newAmount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error('Updated amount must be a positive number.');
    }

    const customer = data.customers.find((c) => c.id === latest.customerId);
    const oldSigned = latest.type === 'payment' ? -latest.amount : latest.amount;
    const newSigned = latest.type === 'payment' ? -numericAmount : numericAmount;

    if (customer) {
      customer.balance = Math.max(0, customer.balance - oldSigned + newSigned);
      customer.updatedAt = new Date().toISOString();
      latest.balanceAfter = customer.balance;
    }

    latest.amount = numericAmount;
    latest.editedAt = new Date().toISOString();
    this.writeData(data);

    return {
      transaction: latest,
      customer,
      summary: this.computeSummary(data),
    };
  }

  undoLastTransaction() {
    const data = this.readData();
    const removed = data.transactions.shift();
    if (!removed) {
      return null;
    }

    const customer = data.customers.find((c) => c.id === removed.customerId);
    if (customer) {
      const revertDelta =
        removed.type === 'payment' ? removed.amount : -removed.amount;
      customer.balance = Math.max(0, customer.balance + revertDelta);
      customer.updatedAt = new Date().toISOString();
    }

    this.writeData(data);
    return {
      undoneTransaction: removed,
      customer,
      summary: this.computeSummary(data),
    };
  }

  addCustomer({ name, label = 'Neighborhood Customer', phone = '', preferredLang = 'hi-IN' }) {
    const data = this.readData();
    const customer = {
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      label: label.trim(),
      phone: phone.replace(/\D/g, ''),
      preferredLang,
      balance: 0,
      updatedAt: new Date().toISOString(),
    };
    data.customers.unshift(customer);
    this.writeData(data);
    return customer;
  }

  resetDemo() {
    const seed = createSeedData();
    this.writeData(seed);
    return {
      ...seed,
      summary: this.computeSummary(seed),
    };
  }
}

