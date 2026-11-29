const multer = require('multer');
const User = require('../models/User');
const { encryptSecret, decryptSecret, maskToken } = require('../utils/telegramCrypto');
const { testTelegramCredentials, dispatchToTelegram } = require('../utils/telegramDispatcher');

// Configure RAM-only multer memory storage (Zero disk writing)
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB maximum (Telegram Bot API standard file limit)
  },
});

/**
 * Resolves Telegram credentials with strict precedence:
 * 1. Request body / headers (ephemeral per-call credentials)
 * 2. User's saved encrypted profile settings
 * 3. Server environment defaults (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID)
 */
async function resolveCredentials(user, body = {}, headers = {}) {
  let botToken = body.botToken || headers['x-telegram-bot-token'];
  let chatId = body.chatId || headers['x-telegram-chat-id'];

  // If not supplied in request, check user's saved encrypted config
  if (!botToken && user && user.telegramConfig && user.telegramConfig.botTokenEncrypted) {
    botToken = decryptSecret(user.telegramConfig.botTokenEncrypted);
  }

  if (!chatId && user && user.telegramConfig && user.telegramConfig.chatId) {
    chatId = user.telegramConfig.chatId;
  }

  // Fallback to server env if configured
  if (!botToken && process.env.TELEGRAM_BOT_TOKEN) {
    botToken = process.env.TELEGRAM_BOT_TOKEN;
  }

  if (!chatId && process.env.TELEGRAM_CHAT_ID) {
    chatId = process.env.TELEGRAM_CHAT_ID;
  }

  return { botToken, chatId };
}

/**
 * GET /api/telegram-relay/config
 * Returns current configuration status and masked bot token.
 */
const getConfig = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+telegramConfig');
    const userConfig = user?.telegramConfig;

    let hasUserConfig = false;
    let botTokenMasked = '';

    if (userConfig?.botTokenEncrypted) {
      const decrypted = decryptSecret(userConfig.botTokenEncrypted);
      if (decrypted) {
        hasUserConfig = true;
        botTokenMasked = maskToken(decrypted);
      }
    }

    const hasServerDefault = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

    res.status(200).json({
      success: true,
      data: {
        configured: hasUserConfig || hasServerDefault,
        hasUserConfig,
        hasServerDefault,
        botTokenMasked: botTokenMasked || (hasServerDefault ? maskToken(process.env.TELEGRAM_BOT_TOKEN) : ''),
        chatId: userConfig?.chatId || (hasServerDefault ? process.env.TELEGRAM_CHAT_ID : ''),
        protectContentDefault: Boolean(userConfig?.protectContentDefault),
        silentDefault: Boolean(userConfig?.silentDefault),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/telegram-relay/config
 * Encrypts and saves Telegram credentials securely in user profile.
 */
const saveConfig = async (req, res, next) => {
  try {
    const { botToken, chatId, protectContentDefault = false, silentDefault = false } = req.body;

    if (!botToken || !chatId) {
      return res.status(400).json({
        success: false,
        message: 'Both botToken and chatId are required.',
      });
    }

    // Encrypt the sensitive token before database write
    const botTokenEncrypted = encryptSecret(botToken.trim());

    await User.findByIdAndUpdate(req.user._id, {
      telegramConfig: {
        botTokenEncrypted,
        chatId: chatId.trim(),
        protectContentDefault: Boolean(protectContentDefault),
        silentDefault: Boolean(silentDefault),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Telegram credentials encrypted and saved securely.',
      data: {
        botTokenMasked: maskToken(botToken.trim()),
        chatId: chatId.trim(),
        protectContentDefault: Boolean(protectContentDefault),
        silentDefault: Boolean(silentDefault),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/telegram-relay/config
 * Clears saved Telegram credentials from user profile.
 */
const clearConfig = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { telegramConfig: 1 },
    });

    res.status(200).json({
      success: true,
      message: 'Telegram credentials wiped from your account.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/telegram-relay/test-connection
 * Tests bot token validity and chat access.
 */
const testConnection = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+telegramConfig');
    const { botToken, chatId } = await resolveCredentials(user, req.body, req.headers);

    if (!botToken) {
      return res.status(400).json({
        success: false,
        message: 'Telegram Bot Token is required to test connection.',
      });
    }

    const testResult = await testTelegramCredentials(botToken, chatId);

    res.status(200).json({
      success: true,
      message: 'Telegram connection verified successfully.',
      data: testResult,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to verify Telegram connection.',
    });
  }
};

/**
 * POST /api/telegram-relay/dispatch
 * Accepts a file via in-memory multipart upload, dispatches directly to Telegram,
 * and immediately purges the buffer from memory. ZERO disk writes.
 */
const dispatchMedia = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file received. Please attach a photo, video, or document to dispatch.',
      });
    }

    const user = await User.findById(req.user._id).select('+telegramConfig');
    const { botToken, chatId } = await resolveCredentials(user, req.body, req.headers);

    if (!botToken || !chatId) {
      return res.status(400).json({
        success: false,
        message: 'Telegram Bot Token or Target Chat ID is missing. Configure them in settings or provide them with your upload.',
      });
    }

    const caption = req.body.caption || '';
    const protectContent = req.body.protectContent === 'true' || req.body.protectContent === true;
    const silent = req.body.silent === 'true' || req.body.silent === true;
    const asDocument = req.body.asDocument === 'true' || req.body.asDocument === true;

    // Direct in-memory stream to Telegram API
    const receipt = await dispatchToTelegram(req.file.buffer, req.file, {
      botToken,
      chatId,
      caption,
      protectContent,
      silent,
      asDocument,
    });

    // SECURITY: Nullify memory references explicitly
    req.file.buffer = null;

    res.status(200).json({
      success: true,
      message: 'Media dispatched directly to your private Telegram channel.',
      data: receipt,
    });
  } catch (error) {
    // Ensure memory buffer is nulled on error too
    if (req.file) {
      req.file.buffer = null;
    }
    next(error);
  }
};

module.exports = {
  memoryUpload,
  getConfig,
  saveConfig,
  clearConfig,
  testConnection,
  dispatchMedia,
};
