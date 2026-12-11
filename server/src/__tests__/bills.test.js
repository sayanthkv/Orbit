const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');

const {
  encryptConsumerNumber,
  decryptConsumerNumber,
  maskConsumerNumber,
} = require('../utils/billCrypto');
const { computeBillStatus, computeNextDueDate } = require('../utils/billStatus');
const { recalculateBillStatuses } = require('../services/billStatusService');
const billController = require('../controllers/billController');
const Bill = require('../models/Bill');
const CashTransaction = require('../models/CashTransaction');

describe('Bills & Dues Tracker Module Tests', () => {
  const originalBillFind = Bill.find;
  const originalBillFindOne = Bill.findOne;
  const originalBillCreate = Bill.create;
  const originalCashCreate = CashTransaction.create;

  afterEach(() => {
    Bill.find = originalBillFind;
    Bill.findOne = originalBillFindOne;
    Bill.create = originalBillCreate;
    CashTransaction.create = originalCashCreate;
  });

  describe('Consumer Number AES-256-GCM Encryption & Masking', () => {
    it('should encrypt and decrypt consumer numbers accurately using env key', () => {
      const secret = 'test_bill_encryption_key_32_characters';
      const consumerNo = '1155223344556';
      const encrypted = encryptConsumerNumber(consumerNo, secret);

      assert.notStrictEqual(encrypted, consumerNo);
      assert.match(encrypted, /^[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/);
      assert.strictEqual(decryptConsumerNumber(encrypted, secret), consumerNo);
    });

    it('should mask consumer numbers leaving only the last 4 digits visible', () => {
      assert.strictEqual(maskConsumerNumber('1155223344556'), '*********4556');
      assert.strictEqual(maskConsumerNumber('1234'), '****');
    });
  });

  describe('Bill Status & Recurrence Calculations', () => {
    it('should classify upcoming, due_soon (<= 5 days), overdue (< 0 days), and paid', () => {
      const ref = new Date('2026-12-10T10:00:00.000Z');

      assert.strictEqual(computeBillStatus('2026-12-20T00:00:00.000Z', 'upcoming', ref), 'upcoming');
      assert.strictEqual(computeBillStatus('2026-12-15T00:00:00.000Z', 'upcoming', ref), 'due_soon');
      assert.strictEqual(computeBillStatus('2026-12-10T00:00:00.000Z', 'upcoming', ref), 'due_soon');
      assert.strictEqual(computeBillStatus('2026-12-08T00:00:00.000Z', 'upcoming', ref), 'overdue');
      assert.strictEqual(computeBillStatus('2026-12-01T00:00:00.000Z', 'paid', ref), 'paid');
    });

    it('should advance recurring due dates for monthly, bi-monthly, and quarterly intervals', () => {
      const base = new Date('2026-01-15T00:00:00.000Z');
      assert.strictEqual(computeNextDueDate(base, 'monthly').getMonth(), 1); // Feb
      assert.strictEqual(computeNextDueDate(base, 'bi-monthly').getMonth(), 2); // Mar
      assert.strictEqual(computeNextDueDate(base, 'quarterly').getMonth(), 3); // Apr
    });
  });

  describe('Status Recalculation Job & Pay-Bill Flow', () => {
    it('should idempotently recalculate due_soon and overdue statuses without altering paid bills', async () => {
      const ref = new Date('2026-12-10T00:00:00.000Z');
      let saveCalls = 0;

      const store = [
        {
          _id: 'b1',
          dueDate: new Date('2026-12-13T00:00:00.000Z'),
          status: 'upcoming',
          save: async function () {
            saveCalls++;
          },
        },
        {
          _id: 'b2',
          dueDate: new Date('2026-12-05T00:00:00.000Z'),
          status: 'due_soon',
          save: async function () {
            saveCalls++;
          },
        },
      ];

      Bill.find = async (query) => {
        assert.deepStrictEqual(query, { status: { $ne: 'paid' } });
        return store;
      };

      const firstRun = await recalculateBillStatuses(ref);
      assert.strictEqual(firstRun.checked, 2);
      assert.strictEqual(firstRun.updated, 2);
      assert.strictEqual(store[0].status, 'due_soon');
      assert.strictEqual(store[1].status, 'overdue');
      assert.strictEqual(saveCalls, 2);

      // Second run with same reference date should be idempotent (0 updates)
      const secondRun = await recalculateBillStatuses(ref);
      assert.strictEqual(secondRun.updated, 0);
      assert.strictEqual(saveCalls, 2);
    });

    it('should mark bill paid, create linked expense, and generate next recurring bill', async () => {
      const userId = new mongoose.Types.ObjectId();
      const billId = new mongoose.Types.ObjectId();
      const createdExpenses = [];
      const createdBills = [];

      const recurringBillDoc = {
        _id: billId,
        userId,
        provider: 'KSEB',
        customProviderName: '',
        consumerNumberEncrypted: encryptConsumerNumber('7766554433'),
        consumerNumberMasked: maskConsumerNumber('7766554433'),
        nickname: 'Office Electricity',
        amount: 2100,
        dueDate: new Date('2026-12-12T00:00:00.000Z'),
        status: 'due_soon',
        notes: 'Ground floor meter',
        recurring: true,
        recurrenceInterval: 'bi-monthly',
        paidAt: null,
        linkedExpenseId: null,
        save: async function () {
          return this;
        },
        toObject: function () {
          const { save, toObject, ...rest } = this;
          return { ...rest };
        },
      };

      Bill.findOne = () => ({
        select: async () => recurringBillDoc,
      });

      CashTransaction.create = async (data) => {
        const tx = { _id: new mongoose.Types.ObjectId(), ...data };
        createdExpenses.push(tx);
        return tx;
      };

      Bill.create = async (data) => {
        const nextDoc = { _id: new mongoose.Types.ObjectId(), ...data };
        createdBills.push(nextDoc);
        return nextDoc;
      };

      let statusCode = 0;
      let payload = null;
      const req = {
        params: { id: billId.toString() },
        user: { _id: userId },
        body: { source: 'cash' },
      };
      const res = {
        status(code) {
          statusCode = code;
          return this;
        },
        json(data) {
          payload = data;
          return this;
        },
      };

      await billController.payBill(req, res, (err) => {
        if (err) throw err;
      });

      assert.strictEqual(statusCode, 200);
      assert.strictEqual(payload.success, true);
      assert.strictEqual(payload.data.bill.status, 'paid');
      assert.strictEqual(payload.data.bill.consumerNumberEncrypted, undefined);
      assert.ok(payload.data.bill.paidAt);

      assert.strictEqual(createdExpenses.length, 1);
      assert.strictEqual(createdExpenses[0].category, 'Bills & Utilities');
      assert.strictEqual(createdExpenses[0].amount, 2100);
      assert.strictEqual(createdExpenses[0].billId.toString(), billId.toString());

      assert.strictEqual(createdBills.length, 1);
      assert.strictEqual(createdBills[0].provider, 'KSEB');
      assert.strictEqual(new Date(createdBills[0].dueDate).getMonth(), 1); // Feb 2027
    });
  });
});
