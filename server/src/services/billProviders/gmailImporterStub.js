const { BaseBillProvider } = require('./baseProvider');

/**
 * Phase 2 Extension Point: Gmail-based Bill Importer
 *
 * Planned capability:
 * - Connect via Google OAuth (gmail.readonly scope)
 * - Match sender domains (e.g. KSEB, KWA, IOAGPL e-bills)
 * - Extract amount, dueDate, consumerNumber, and billingPeriod into Bill drafts
 */
class GmailImporterStub extends BaseBillProvider {
  constructor() {
    super('GMAIL_IMPORTER');
  }

  async fetchLatestBill(_userId, _consumerNumber) {
    return null; // Phase 2: Not yet enabled
  }

  /**
   * Parses raw email subject/body into a normalized bill candidate.
   * @param {{ subject: string, body: string, from: string }} _emailPayload
   */
  parseEmailToBill(_emailPayload) {
    return null;
  }
}

module.exports = new GmailImporterStub();
