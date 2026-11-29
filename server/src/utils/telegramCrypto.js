const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard 96-bit IV for GCM
const TAG_LENGTH = 16; // Standard 128-bit auth tag

/**
 * Derives a deterministic 32-byte key from a secret string.
 */
function getDerivedKey(secret = process.env.JWT_SECRET || 'orbit-default-fallback-key-32-chars') {
  return crypto.scryptSync(secret, 'orbit_telegram_crypto_salt_2026', 32);
}

/**
 * Encrypts a string using AES-256-GCM.
 * Output format: iv:tag:ciphertext (hex-encoded)
 */
function encryptSecret(plainText, secret) {
  if (!plainText) return '';
  const key = getDerivedKey(secret);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts an AES-256-GCM encrypted string.
 */
function decryptSecret(cipherPackage, secret) {
  if (!cipherPackage) return '';
  try {
    const parts = cipherPackage.split(':');
    if (parts.length !== 3) return '';

    const [ivHex, tagHex, encryptedHex] = parts;
    const key = getDerivedKey(secret);
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    return '';
  }
}

/**
 * Safely masks a Telegram Bot Token for UI display (e.g., 718293****xyz)
 */
function maskToken(token) {
  if (!token || typeof token !== 'string') return '';
  if (token.length <= 10) return '********';
  const prefix = token.slice(0, 6);
  const suffix = token.slice(-4);
  return `${prefix}${'*'.repeat(token.length - 10)}${suffix}`;
}

/**
 * Computes a fast SHA-256 hash of a buffer for transit verification receipts.
 */
function computeChecksum(buffer) {
  if (!buffer) return '';
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

module.exports = {
  encryptSecret,
  decryptSecret,
  maskToken,
  computeChecksum,
};
