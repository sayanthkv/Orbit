const DUE_SOON_DAYS = 5;

/**
 * Calculates bill status ('upcoming' | 'due_soon' | 'overdue' | 'paid')
 * based on dueDate relative to referenceDate.
 * @param {Date|string} dueDate
 * @param {string} [currentStatus]
 * @param {Date} [referenceDate]
 * @returns {'upcoming'|'due_soon'|'overdue'|'paid'}
 */
function computeBillStatus(dueDate, currentStatus = 'upcoming', referenceDate = new Date()) {
  if (currentStatus === 'paid') return 'paid';

  const due = new Date(dueDate);
  if (isNaN(due.getTime())) return 'upcoming';

  // Compare calendar days in UTC/local midnight to avoid intra-day flapping
  const refMidnight = new Date(referenceDate);
  refMidnight.setHours(0, 0, 0, 0);

  const dueMidnight = new Date(due);
  dueMidnight.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((dueMidnight.getTime() - refMidnight.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 'overdue';
  if (diffDays <= DUE_SOON_DAYS) return 'due_soon';
  return 'upcoming';
}

/**
 * Computes the next due date for a recurring bill.
 * @param {Date|string} currentDueDate
 * @param {'monthly'|'bi-monthly'|'quarterly'} interval
 * @returns {Date}
 */
function computeNextDueDate(currentDueDate, interval = 'monthly') {
  const next = new Date(currentDueDate);
  switch (interval) {
    case 'bi-monthly':
      next.setMonth(next.getMonth() + 2);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'monthly':
    default:
      next.setMonth(next.getMonth() + 1);
      break;
  }
  return next;
}

module.exports = {
  DUE_SOON_DAYS,
  computeBillStatus,
  computeNextDueDate,
};
