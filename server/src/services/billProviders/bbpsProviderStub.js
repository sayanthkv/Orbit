const { BaseBillProvider } = require('./baseProvider');

/**
 * Phase 2 Extension Point: BBPS (Bharat Bill Payment System) Bill Fetch Provider
 *
 * Planned capability:
 * - Integrate with a licensed BBPS Operating Unit (BBPOU) aggregator
 * - Fetch live bill amount and due date by billerId + consumerNumber
 */
class BbpsProviderStub extends BaseBillProvider {
  constructor() {
    super('BBPS');
  }

  async fetchLatestBill(_userId, _consumerNumber) {
    return null; // Phase 2: Not yet enabled
  }
}

module.exports = new BbpsProviderStub();
