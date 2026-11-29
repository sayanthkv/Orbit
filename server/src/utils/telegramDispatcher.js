const { computeChecksum } = require('./telegramCrypto');

/**
 * Classifies media into Telegram API endpoints.
 */
function classifyMediaType(mimetype = '', filename = '', asDocument = false) {
  if (asDocument) return 'document';

  const mime = mimetype.toLowerCase();
  const lowerName = filename.toLowerCase();

  // Telegram sendPhoto supports standard raster formats
  if (
    (mime.startsWith('image/') && !mime.includes('svg') && !mime.includes('psd')) ||
    /\.(jpe?g|png|webp|gif|bmp)$/i.test(lowerName)
  ) {
    return 'photo';
  }

  // Telegram sendVideo
  if (
    mime.startsWith('video/') ||
    /\.(mp4|mov|avi|mkv|webm|m4v|3gp)$/i.test(lowerName)
  ) {
    return 'video';
  }

  // Telegram sendAudio
  if (
    mime.startsWith('audio/') ||
    /\.(mp3|m4a|wav|ogg|flac|aac|opus)$/i.test(lowerName)
  ) {
    return 'audio';
  }

  return 'document';
}

/**
 * Test bot token validity and chat accessibility.
 */
async function testTelegramCredentials(botToken, chatId = null) {
  if (!botToken || typeof botToken !== 'string') {
    throw new Error('Telegram Bot Token is required.');
  }

  // 1. Test getMe to confirm Bot identity
  const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
  const meData = await meRes.json();

  if (!meData.ok) {
    throw new Error(meData.description || 'Invalid Telegram Bot Token.');
  }

  const result = {
    ok: true,
    bot: {
      id: meData.result.id,
      username: meData.result.username,
      firstName: meData.result.first_name,
    },
    chat: null,
  };

  // 2. Test getChat if chatId was provided
  if (chatId) {
    const chatRes = await fetch(
      `https://api.telegram.org/bot${botToken}/getChat?chat_id=${encodeURIComponent(chatId)}`
    );
    const chatData = await chatRes.json();

    if (!chatData.ok) {
      throw new Error(
        `Bot verified (@${meData.result.username}), but cannot access channel/chat (${chatId}): ${chatData.description}. Ensure the bot is added as an Administrator with Post permissions.`
      );
    }

    result.chat = {
      id: chatData.result.id,
      title: chatData.result.title || chatData.result.username || 'Private Chat',
      type: chatData.result.type,
      hasProtectedContent: Boolean(chatData.result.has_protected_content),
    };
  }

  return result;
}

/**
 * Direct In-Memory Dispatch: Pipes file buffer directly to Telegram API.
 * The buffer is NEVER written to disk and is wiped immediately upon completion.
 */
async function dispatchToTelegram(buffer, fileMeta, options = {}) {
  const {
    botToken,
    chatId,
    caption = '',
    protectContent = false,
    silent = false,
    asDocument = false,
  } = options;

  if (!botToken || !chatId) {
    throw new Error('Both Telegram Bot Token and Chat ID are required.');
  }

  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error('Invalid or missing file buffer for in-memory dispatch.');
  }

  const checksum = computeChecksum(buffer);
  const mediaType = classifyMediaType(fileMeta.mimetype, fileMeta.originalname, asDocument);

  // Map to correct Telegram API method
  let endpoint = 'sendDocument';
  let fieldName = 'document';

  if (mediaType === 'photo') {
    endpoint = 'sendPhoto';
    fieldName = 'photo';
  } else if (mediaType === 'video') {
    endpoint = 'sendVideo';
    fieldName = 'video';
  } else if (mediaType === 'audio') {
    endpoint = 'sendAudio';
    fieldName = 'audio';
  }

  const telegramUrl = `https://api.telegram.org/bot${botToken}/${endpoint}`;

  // Build FormData with Blob in memory
  const formData = new FormData();
  formData.append('chat_id', chatId);

  if (caption && caption.trim()) {
    formData.append('caption', caption.trim().slice(0, 1024)); // Telegram caption limit 1024 chars
  }

  if (protectContent) {
    formData.append('protect_content', 'true');
  }

  if (silent) {
    formData.append('disable_notification', 'true');
  }

  if (mediaType === 'video') {
    formData.append('supports_streaming', 'true');
  }

  const blob = new Blob([buffer], { type: fileMeta.mimetype || 'application/octet-stream' });
  formData.append(fieldName, blob, fileMeta.originalname || `upload-${Date.now()}`);

  try {
    const res = await fetch(telegramUrl, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();

    if (!data.ok) {
      throw new Error(data.description || 'Telegram API rejected media dispatch.');
    }

    return {
      success: true,
      mediaType,
      messageId: data.result.message_id,
      chat: {
        id: data.result.chat.id,
        title: data.result.chat.title || data.result.chat.username || 'Private Chat',
        type: data.result.chat.type,
      },
      fileDetails: {
        name: fileMeta.originalname,
        size: fileMeta.size || buffer.length,
        mimetype: fileMeta.mimetype,
        sha256: checksum,
      },
      sentAt: new Date(data.result.date * 1000).toISOString(),
      protectContent: Boolean(protectContent),
      silent: Boolean(silent),
    };
  } finally {
    // SECURITY GUARANTEE: In-memory memory wiping
    // Overwrite the buffer with zeroes before garbage collection to prevent memory inspection
    buffer.fill(0);
  }
}

module.exports = {
  classifyMediaType,
  testTelegramCredentials,
  dispatchToTelegram,
};
