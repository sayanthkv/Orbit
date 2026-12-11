const Bill = require('../models/Bill');
const { computeBillStatus } = require('../utils/billStatus');

/**
 * Idempotently recalculates status ('upcoming' | 'due_soon' | 'overdue') for all unpaid bills.
 * Never modifies bills already marked 'paid'.
 * @param {Date} [referenceDate]
 * @returns {Promise<{ checked: number, updated: number }>}
 */
async function recalculateBillStatuses(referenceDate = new Date()) {
  const unpaidBills = await Bill.find({ status: { $ne: 'paid' } });
  let updated = 0;

  for (const bill of unpaidBills) {
    const nextStatus = computeBillStatus(bill.dueDate, bill.status, referenceDate);
    if (nextStatus !== bill.status) {
      bill.status = nextStatus;
      await bill.save();
      updated++;
    }
  }

  return { checked: unpaidBills.length, updated };
}

/**
 * Extension point for future email/push reminders.
 * Returns unpaid bills that are due_soon or overdue for a given user (or all users).
 * @param {string|null} [userId]
 */
async function getReminderCandidates(userId = null) {
  const query = { status: { $in: ['due_soon', 'overdue'] } };
  if (userId) query.userId = userId;
  return Bill.find(query).sort({ dueDate: 1 });
}

module.exports = {
  recalculateBillStatuses,
  getReminderCandidates,
};
