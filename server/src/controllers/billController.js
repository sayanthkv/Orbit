const mongoose = require('mongoose');
const Bill = require('../models/Bill');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const CashTransaction = require('../models/CashTransaction');
const { encryptConsumerNumber, maskConsumerNumber } = require('../utils/billCrypto');
const { computeBillStatus, computeNextDueDate } = require('../utils/billStatus');

/**
 * Helper to create a linked expense in Transaction (bank) or CashTransaction (cash)
 * when a bill is marked paid. Category is always "Bills & Utilities".
 */
async function createExpenseForBill(userId, bill, { source = 'bank', accountId = null, paidDate = new Date() } = {}) {
  const providerLabel =
    bill.provider === 'OTHER' && bill.customProviderName
      ? bill.customProviderName
      : bill.provider;
  const note = `Bill Paid: ${bill.nickname} (${providerLabel} • ${bill.consumerNumberMasked})`;

  if (source === 'cash') {
    const cashTx = await CashTransaction.create({
      user: userId,
      type: 'expense',
      amount: Number(bill.amount),
      category: 'Bills & Utilities',
      date: paidDate,
      note,
      tags: ['#bill', `#${bill.provider.toLowerCase()}`],
      billId: bill._id,
    });
    return { expenseId: cashTx._id, source: 'cash' };
  }

  // Resolve target bank account (explicit accountId or user's first active account)
  let targetAccountId = accountId && mongoose.Types.ObjectId.isValid(accountId) ? accountId : null;
  if (targetAccountId) {
    const ownedAccount = await Account.findOne({ _id: targetAccountId, user: userId });
    if (!ownedAccount) {
      targetAccountId = null;
    }
  } else {
    const firstAccount = await Account.findOne({ user: userId, isArchived: false }).sort({ createdAt: 1 });
    if (firstAccount) {
      targetAccountId = firstAccount._id;
    }
  }

  if (targetAccountId) {
    const tx = await Transaction.create({
      user: userId,
      account: targetAccountId,
      type: 'expense',
      amount: Number(bill.amount),
      category: 'Bills & Utilities',
      date: paidDate,
      note,
      tags: ['#bill', `#${bill.provider.toLowerCase()}`],
      billId: bill._id,
    });
    return { expenseId: tx._id, source: 'bank' };
  }

  // Fallback to CashTransaction if user has no bank accounts yet
  const fallbackCashTx = await CashTransaction.create({
    user: userId,
    type: 'expense',
    amount: Number(bill.amount),
    category: 'Bills & Utilities',
    date: paidDate,
    note,
    tags: ['#bill', `#${bill.provider.toLowerCase()}`],
    billId: bill._id,
  });
  return { expenseId: fallbackCashTx._id, source: 'cash' };
}

/**
 * GET /api/bills - List bills for the authenticated user, sorted by dueDate ascending.
 */
exports.getBills = async (req, res, next) => {
  try {
    const { provider, status } = req.query;
    const query = { userId: req.user._id };

    if (provider && provider !== 'ALL') {
      query.provider = provider;
    }
    if (status && status !== 'all') {
      query.status = status;
    }

    const bills = await Bill.find(query).sort({ dueDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: bills,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bills/summary - Returns total pending amount, due soon count, overdue count, and next due bill.
 */
exports.getBillsSummary = async (req, res, next) => {
  try {
    const unpaidBills = await Bill.find({
      userId: req.user._id,
      status: { $ne: 'paid' },
    }).sort({ dueDate: 1 });

    let totalPendingAmount = 0;
    let dueSoonCount = 0;
    let overdueCount = 0;

    for (const bill of unpaidBills) {
      totalPendingAmount += Number(bill.amount) || 0;
      if (bill.status === 'due_soon') dueSoonCount++;
      if (bill.status === 'overdue') overdueCount++;
    }

    const nextDueBill = unpaidBills.length > 0 ? unpaidBills[0] : null;

    res.status(200).json({
      success: true,
      data: {
        totalPendingAmount,
        pendingCount: unpaidBills.length,
        dueSoonCount,
        overdueCount,
        nextDueBill,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/bills - Create a new bill with encrypted consumer number.
 */
exports.createBill = async (req, res, next) => {
  try {
    const {
      provider,
      customProviderName,
      consumerNumber,
      nickname,
      amount,
      dueDate,
      billingPeriod,
      notes,
      recurring,
      recurrenceInterval,
    } = req.body;

    const parsedDueDate = new Date(dueDate);
    if (isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid due date provided.',
      });
    }

    const status = computeBillStatus(parsedDueDate, 'upcoming');

    const bill = await Bill.create({
      userId: req.user._id,
      provider,
      customProviderName: provider === 'OTHER' ? customProviderName : '',
      consumerNumberEncrypted: encryptConsumerNumber(consumerNumber),
      consumerNumberMasked: maskConsumerNumber(consumerNumber),
      nickname,
      amount: Number(amount),
      dueDate: parsedDueDate,
      status,
      billingPeriod: billingPeriod || '',
      notes: notes || '',
      recurring: Boolean(recurring),
      recurrenceInterval: recurring ? recurrenceInterval || 'monthly' : 'monthly',
    });

    res.status(201).json({
      success: true,
      message: 'Bill added successfully.',
      data: bill,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/bills/:id - Update an existing bill owned by the authenticated user.
 */
exports.updateBill = async (req, res, next) => {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, userId: req.user._id }).select(
      '+consumerNumberEncrypted'
    );

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: 'Bill not found.',
      });
    }

    const {
      provider,
      customProviderName,
      consumerNumber,
      nickname,
      amount,
      dueDate,
      billingPeriod,
      notes,
      recurring,
      recurrenceInterval,
    } = req.body;

    if (provider !== undefined) {
      bill.provider = provider;
      if (provider !== 'OTHER') bill.customProviderName = '';
    }
    if (customProviderName !== undefined && bill.provider === 'OTHER') {
      bill.customProviderName = customProviderName;
    }
    if (consumerNumber !== undefined && consumerNumber.trim()) {
      bill.consumerNumberEncrypted = encryptConsumerNumber(consumerNumber);
      bill.consumerNumberMasked = maskConsumerNumber(consumerNumber);
    }
    if (nickname !== undefined) bill.nickname = nickname;
    if (amount !== undefined) bill.amount = Number(amount);
    if (dueDate !== undefined) {
      const parsedDueDate = new Date(dueDate);
      if (isNaN(parsedDueDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid due date provided.' });
      }
      bill.dueDate = parsedDueDate;
      if (bill.status !== 'paid') {
        bill.status = computeBillStatus(parsedDueDate, bill.status);
      }
    }
    if (billingPeriod !== undefined) bill.billingPeriod = billingPeriod;
    if (notes !== undefined) bill.notes = notes;
    if (recurring !== undefined) bill.recurring = Boolean(recurring);
    if (recurrenceInterval !== undefined) bill.recurrenceInterval = recurrenceInterval;

    await bill.save();

    // Strip encrypted field before returning
    const safeBill = bill.toObject();
    delete safeBill.consumerNumberEncrypted;

    res.status(200).json({
      success: true,
      message: 'Bill updated successfully.',
      data: safeBill,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/bills/:id - Delete a bill owned by the authenticated user.
 */
exports.deleteBill = async (req, res, next) => {
  try {
    const bill = await Bill.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: 'Bill not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Bill deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/bills/:id/pay - Marks bill as paid, creates an expense entry,
 * and generates the next bill if recurring is enabled.
 */
exports.payBill = async (req, res, next) => {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, userId: req.user._id }).select(
      '+consumerNumberEncrypted'
    );

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: 'Bill not found.',
      });
    }

    if (bill.status === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'This bill has already been marked as paid.',
      });
    }

    const paidDate = req.body.paidAt ? new Date(req.body.paidAt) : new Date();
    const { source = 'bank', accountId = null } = req.body;

    // 1. Create linked expense entry in Expense Tracker
    const expenseResult = await createExpenseForBill(req.user._id, bill, {
      source,
      accountId,
      paidDate,
    });

    // 2. Mark current bill paid
    bill.status = 'paid';
    bill.paidAt = paidDate;
    bill.linkedExpenseId = expenseResult.expenseId;
    await bill.save();

    // 3. If recurring, generate the next cycle's bill
    let nextBill = null;
    if (bill.recurring) {
      const nextDueDate = computeNextDueDate(bill.dueDate, bill.recurrenceInterval);
      const nextStatus = computeBillStatus(nextDueDate, 'upcoming');

      nextBill = await Bill.create({
        userId: bill.userId,
        provider: bill.provider,
        customProviderName: bill.customProviderName,
        consumerNumberEncrypted: bill.consumerNumberEncrypted,
        consumerNumberMasked: bill.consumerNumberMasked,
        nickname: bill.nickname,
        amount: bill.amount,
        dueDate: nextDueDate,
        status: nextStatus,
        billingPeriod: '',
        notes: bill.notes,
        recurring: true,
        recurrenceInterval: bill.recurrenceInterval,
      });
    }

    const safeBill = bill.toObject();
    delete safeBill.consumerNumberEncrypted;

    res.status(200).json({
      success: true,
      message: nextBill
        ? 'Bill marked as paid, expense logged, and next recurring bill scheduled.'
        : 'Bill marked as paid and expense logged.',
      data: {
        bill: safeBill,
        expense: expenseResult,
        nextBill,
      },
    });
  } catch (error) {
    next(error);
  }
};
