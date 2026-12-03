/**
 * Pure calculation utilities for Product & Warranty Vault.
 * Stateless and unit-tested to guarantee accuracy across frontend and backend.
 */

/**
 * Calculates warranty expiration date from a start date and period in months.
 * @param {Date|string|number} startDate - Warranty coverage start date.
 * @param {number} periodMonths - Coverage duration in months.
 * @returns {Date|null} Computed expiration date, or null if startDate is invalid.
 */
function calculateWarrantyExpiry(startDate, periodMonths) {
  if (!startDate) return null;
  const start = new Date(startDate);
  if (isNaN(start.getTime())) return null;

  const months = Math.max(0, Number(periodMonths) || 0);
  const expiry = new Date(start);
  expiry.setMonth(expiry.getMonth() + months);
  return expiry;
}

/**
 * Calculates warranty status and remaining days relative to a reference date.
 */
function getWarrantyStatus(warranty, referenceDate = new Date()) {
  if (!warranty || !warranty.hasWarranty || warranty.type === 'none') {
    return {
      status: 'no_warranty',
      daysRemaining: null,
      label: 'No Warranty',
      color: 'zinc',
    };
  }

  if (warranty.type === 'lifetime') {
    return {
      status: 'lifetime',
      daysRemaining: Infinity,
      label: 'Lifetime Coverage',
      color: 'cyan',
    };
  }

  const expiry = warranty.expiryDate ? new Date(warranty.expiryDate) : null;
  if (!expiry || isNaN(expiry.getTime())) {
    return {
      status: 'unknown',
      daysRemaining: null,
      label: 'Date Unknown',
      color: 'zinc',
    };
  }

  const now = new Date(referenceDate);
  const diffMs = expiry.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return {
      status: 'expired',
      daysRemaining: 0,
      label: `Expired ${Math.abs(diffDays)}d ago`,
      color: 'rose',
    };
  } else if (diffDays <= 30) {
    return {
      status: 'expiring_soon',
      daysRemaining: diffDays,
      label: `Expires in ${diffDays}d`,
      color: 'amber',
    };
  } else {
    return {
      status: 'active',
      daysRemaining: diffDays,
      label: `${diffDays}d remaining`,
      color: 'emerald',
    };
  }
}

/**
 * Computes portfolio metrics: total valuation, active coverage count, room distribution, category distribution.
 */
function computePortfolioMetrics(products = [], referenceDate = new Date()) {
  let totalAssetValue = 0;
  let activeWarrantyValue = 0;
  let expiredWarrantyValue = 0;
  let activeWarrantyCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;

  const categoryMap = {};
  const roomMap = {};

  products.forEach((p) => {
    const price = Number(p.purchasePrice) || 0;
    totalAssetValue += price;

    const wStatus = getWarrantyStatus(p.warranty, referenceDate);
    if (wStatus.status === 'active' || wStatus.status === 'lifetime') {
      activeWarrantyCount += 1;
      activeWarrantyValue += price;
    } else if (wStatus.status === 'expiring_soon') {
      activeWarrantyCount += 1;
      expiringSoonCount += 1;
      activeWarrantyValue += price;
    } else if (wStatus.status === 'expired') {
      expiredCount += 1;
      expiredWarrantyValue += price;
    }

    // Category distribution
    const cat = p.category || 'other';
    categoryMap[cat] = (categoryMap[cat] || 0) + price;

    // Room distribution
    const room = p.roomLocation || 'Living Room';
    roomMap[room] = (roomMap[room] || 0) + price;
  });

  const warrantyCoveragePercent =
    totalAssetValue > 0 ? Math.round((activeWarrantyValue / totalAssetValue) * 100) : 0;

  return {
    totalProducts: products.length,
    totalAssetValue: Math.round(totalAssetValue),
    activeWarrantyCount,
    expiringSoonCount,
    expiredCount,
    activeWarrantyValue: Math.round(activeWarrantyValue),
    expiredWarrantyValue: Math.round(expiredWarrantyValue),
    warrantyCoveragePercent,
    categoryBreakdown: categoryMap,
    roomBreakdown: roomMap,
  };
}

module.exports = {
  calculateWarrantyExpiry,
  getWarrantyStatus,
  computePortfolioMetrics,
};
