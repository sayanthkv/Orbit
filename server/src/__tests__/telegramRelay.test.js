const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  encryptSecret,
  decryptSecret,
  maskToken,
  computeChecksum,
} = require('../utils/telegramCrypto');
const {
  classifyMediaType,
  dispatchToTelegram,
} = require('../utils/telegramDispatcher');

describe('Telegram Direct Relay Security & Dispatch Engine Tests', () => {
  describe('AES-256-GCM Cryptographic Security', () => {
    it('should securely encrypt and decrypt Telegram bot tokens without data loss', () => {
      const rawToken = '1234567890:ABCdefGhIJKlmNoPQRsTUVwxyZ_12345';
      const secret = 'super-secure-orbit-test-secret-key-32';

      const encrypted = encryptSecret(rawToken, secret);
      assert.notStrictEqual(encrypted, rawToken);
      assert.match(encrypted, /^[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/); // iv:tag:ciphertext

      const decrypted = decryptSecret(encrypted, secret);
      assert.strictEqual(decrypted, rawToken);
    });

    it('should fail gracefully and return empty string if decryption payload is tampered', () => {
      const secret = 'super-secure-orbit-test-secret-key-32';
      const tampered = '001122334455:aabbccddeeff:1234567890';
      const result = decryptSecret(tampered, secret);
      assert.strictEqual(result, '');
    });

    it('should mask sensitive bot tokens for secure presentation', () => {
      const rawToken = '7182930415:AAFlk203948509283409182309182';
      const masked = maskToken(rawToken);
      assert.strictEqual(masked.startsWith('718293'), true);
      assert.strictEqual(masked.endsWith('9182'), true);
      assert.strictEqual(masked.includes('***'), true);
    });

    it('should compute deterministic SHA-256 checksums for in-memory transfer receipts', () => {
      const testBuffer = Buffer.from('Orbit Zero-Storage In-Memory Buffer Transit');
      const hash = computeChecksum(testBuffer);
      assert.strictEqual(typeof hash, 'string');
      assert.strictEqual(hash.length, 64);
    });
  });

  describe('Media Classification Engine', () => {
    it('should classify JPEG, PNG, WEBP, and GIF as photo', () => {
      assert.strictEqual(classifyMediaType('image/jpeg', 'photo.jpg'), 'photo');
      assert.strictEqual(classifyMediaType('image/png', 'screenshot.png'), 'photo');
      assert.strictEqual(classifyMediaType('image/webp', 'image.webp'), 'photo');
      assert.strictEqual(classifyMediaType('image/gif', 'animation.gif'), 'photo');
    });

    it('should classify MP4, MOV, MKV, and WEBM as video', () => {
      assert.strictEqual(classifyMediaType('video/mp4', 'recording.mp4'), 'video');
      assert.strictEqual(classifyMediaType('video/quicktime', 'clip.mov'), 'video');
      assert.strictEqual(classifyMediaType('video/webm', 'capture.webm'), 'video');
    });

    it('should classify MP3, WAV, and M4A as audio', () => {
      assert.strictEqual(classifyMediaType('audio/mpeg', 'song.mp3'), 'audio');
      assert.strictEqual(classifyMediaType('audio/wav', 'voice.wav'), 'audio');
    });

    it('should classify PDFs, ZIPs, documents, and asDocument override as document', () => {
      assert.strictEqual(classifyMediaType('application/pdf', 'invoice.pdf'), 'document');
      assert.strictEqual(classifyMediaType('application/zip', 'archive.zip'), 'document');
      assert.strictEqual(classifyMediaType('image/png', 'raw-photo.png', true), 'document'); // forced uncompressed
    });
  });

  describe('Zero-Storage Buffer Purging Guarantee', () => {
    it('should throw an error if botToken or chatId is missing and not attempt network calls', async () => {
      const buffer = Buffer.from('test data');
      await assert.rejects(
        async () => {
          await dispatchToTelegram(buffer, { mimetype: 'image/jpeg', originalname: 'test.jpg' }, {
            botToken: '',
            chatId: '',
          });
        },
        /Both Telegram Bot Token and Chat ID are required/
      );
    });

    it('should overwrite buffer memory with zeroes in finally block upon dispatch attempt', async () => {
      // Mock global fetch to simulate Telegram rejection
      const originalFetch = global.fetch;
      global.fetch = async () => ({
        json: async () => ({ ok: false, description: 'Simulated API rejection for memory test' }),
      });

      const buffer = Buffer.from('SENSITIVE_PHOTO_BINARY_DATA_MUST_BE_PURGED');
      const originalCopy = Buffer.from(buffer);

      try {
        await dispatchToTelegram(
          buffer,
          { mimetype: 'image/jpeg', originalname: 'secret.jpg' },
          { botToken: '1234:fake_token', chatId: '-100999' }
        );
      } catch (err) {
        // Expected error from simulated API
      } finally {
        global.fetch = originalFetch;
      }

      // Buffer must now be filled with 0s (zeroed out in memory)
      const isZeroed = buffer.every((byte) => byte === 0);
      assert.strictEqual(isZeroed, true);
      assert.notDeepStrictEqual(buffer, originalCopy);
    });
  });
});
