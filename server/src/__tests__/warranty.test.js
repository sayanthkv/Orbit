const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  calculateWarrantyExpiry,
  getWarrantyStatus,
  computePortfolioMetrics,
} = require('../utils/warrantyCalc');

describe('Product & Warranty Vault Calculation Engine Tests', () => {
  describe('Warranty Expiration Date Calculation', () => {
    it('should compute exact expiry date from start date and months', () => {
      const start = new Date('2025-01-15T00:00:00.000Z');
      const expiry = calculateWarrantyExpiry(start, 12);
      assert.strictEqual(expiry.getFullYear(), 2026);
      assert.strictEqual(expiry.getMonth(), 0); // January
      assert.strictEqual(expiry.getDate(), 15);
    });

    it('should handle multi-year extended warranty (36 months)', () => {
      const start = new Date('2024-05-10T00:00:00.000Z');
      const expiry = calculateWarrantyExpiry(start, 36);
      assert.strictEqual(expiry.getFullYear(), 2027);
      assert.strictEqual(expiry.getMonth(), 4); // May
    });

    it('should return null when startDate is missing or invalid', () => {
      assert.strictEqual(calculateWarrantyExpiry(null, 12), null);
      assert.strictEqual(calculateWarrantyExpiry('invalid-date', 12), null);
    });
  });

  describe('Warranty Status & Remaining Days Calculation', () => {
    it('should identify active warranty when expiry is > 30 days away', () => {
      const ref = new Date('2026-01-01T00:00:00.000Z');
      const warranty = {
        hasWarranty: true,
        type: 'standard',
        expiryDate: new Date('2026-06-01T00:00:00.000Z'),
      };
      const res = getWarrantyStatus(warranty, ref);
      assert.strictEqual(res.status, 'active');
      assert.strictEqual(res.color, 'emerald');
      assert(res.daysRemaining > 30);
    });

    it('should identify expiring soon when expiry is <= 30 days away', () => {
      const ref = new Date('2026-01-01T00:00:00.000Z');
      const warranty = {
        hasWarranty: true,
        type: 'standard',
        expiryDate: new Date('2026-01-15T00:00:00.000Z'),
      };
      const res = getWarrantyStatus(warranty, ref);
      assert.strictEqual(res.status, 'expiring_soon');
      assert.strictEqual(res.color, 'amber');
      assert.strictEqual(res.daysRemaining, 14);
    });

    it('should identify expired warranty when expiry has passed', () => {
      const ref = new Date('2026-01-01T00:00:00.000Z');
      const warranty = {
        hasWarranty: true,
        type: 'standard',
        expiryDate: new Date('2025-12-01T00:00:00.000Z'),
      };
      const res = getWarrantyStatus(warranty, ref);
      assert.strictEqual(res.status, 'expired');
      assert.strictEqual(res.color, 'rose');
    });

    it('should identify lifetime warranty correctly', () => {
      const warranty = {
        hasWarranty: true,
        type: 'lifetime',
      };
      const res = getWarrantyStatus(warranty);
      assert.strictEqual(res.status, 'lifetime');
      assert.strictEqual(res.color, 'cyan');
    });
  });

  describe('Portfolio Metrics & Household Asset Valuation', () => {
    it('should compute total household valuation and warranty coverage percentage', () => {
      const ref = new Date('2026-01-01T00:00:00.000Z');
      const sampleProducts = [
        {
          name: 'Sony Bravia 4K TV',
          category: 'electronics',
          roomLocation: 'Living Room',
          purchasePrice: 65000,
          warranty: {
            hasWarranty: true,
            type: 'standard',
            expiryDate: new Date('2026-10-01T00:00:00.000Z'),
          },
        },
        {
          name: 'Daikin Inverter AC',
          category: 'appliances',
          roomLocation: 'Master Bedroom',
          purchasePrice: 45000,
          warranty: {
            hasWarranty: true,
            type: 'standard',
            expiryDate: new Date('2025-11-01T00:00:00.000Z'), // expired
          },
        },
      ];

      const metrics = computePortfolioMetrics(sampleProducts, ref);
      assert.strictEqual(metrics.totalProducts, 2);
      assert.strictEqual(metrics.totalAssetValue, 110000);
      assert.strictEqual(metrics.activeWarrantyCount, 1);
      assert.strictEqual(metrics.expiredCount, 1);
      assert.strictEqual(metrics.warrantyCoveragePercent, 59); // 65000 / 110000 = ~59%
      assert.strictEqual(metrics.categoryBreakdown.electronics, 65000);
      assert.strictEqual(metrics.roomBreakdown['Living Room'], 65000);
    });
  });
});
