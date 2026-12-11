/**
 * Phase 2 Extension Point: Bill Provider Service Interface
 *
 * All future automated bill fetchers (Gmail OAuth email parser, BBPS Bill Fetch API)
 * implement this interface so provider-specific logic stays decoupled from controllers.
 */
class BaseBillProvider {
  /**
   * @param {string} providerCode - e.g., 'KSEB' | 'KWA' | 'IOAGPL' | 'OTHER'
   */
  constructor(providerCode) {
    this.providerCode = providerCode;
  }

  /**
   * Fetch pending bill details for a consumer.
   * @param {string} _userId
   * @param {string} _consumerNumber
   * @returns {Promise<{amount: number, dueDate: Date, billingPeriod?: string, source: string} | null>}
   */
  async fetchLatestBill(_userId, _consumerNumber) {
    throw new Error(`fetchLatestBill not implemented for provider ${this.providerCode}`);
  }
}

module.exports = { BaseBillProvider };
