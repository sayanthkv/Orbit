const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/**
 * Derives a 32-byte AES key from BILL_ENCRYPTION_KEY (or fallback secret).
 * @param {string} [secret]
 * @returns {Buffer}
 */
function getEncryptionKey(secret) {
  const rawSecret =
    secret ||
    process.env.BILL_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'orbit_dev_bill_encryption_fallback_32';
  return crypto.scryptSync(rawSecret, 'orbit_bill_consumer_salt_v1', 32);
}

/**
 * Encrypts a consumer number using AES-256-GCM.
 * Output format: iv:tag:ciphertext (hex-encoded).
 * @param {string} plainText
 * @param {string} [secret]
 * @returns {string}
 */
function encryptConsumerNumber(plainText, secret) {
  if (!plainText) return '';
  const key = getEncryptionKey(secret);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(String(plainText).trim(), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts an AES-256-GCM encrypted consumer number.
 * @param {string} cipherPackage
 * @param {string} [secret]
 * @returns {string}
 */
function decryptConsumerNumber(cipherPackage, secret) {
  if (!cipherPackage) return '';
  try {
    const parts = cipherPackage.split(':');
    if (parts.length !== 3) return '';
    const [ivHex, tagHex, encryptedHex] = parts;
    const key = getEncryptionKey(secret);
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return '';
  }
}

/**
 * Masks a consumer number for safe UI display (e.g. ******7890).
 * @param {string} rawConsumerNumber
 * @returns {string}
 */
function maskConsumerNumber(rawConsumerNumber) {
  const clean = String(rawConsumerNumber || '').trim();
  if (!clean) return '';
  if (clean.length <= 4) {
    return '*'.repeat(clean.length);
  }
  const visible = clean.slice(-4);
  return `${'*'.repeat(clean.length - 4)}${visible}`;
}

module.exports = {
  encryptConsumerNumber,
  decryptConsumerNumber,
  maskConsumerNumber,
};
