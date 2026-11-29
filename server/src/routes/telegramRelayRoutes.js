const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  memoryUpload,
  getConfig,
  saveConfig,
  clearConfig,
  testConnection,
  dispatchMedia,
} = require('../controllers/telegramRelayController');

const router = express.Router();

// All Telegram Relay routes require user authentication
router.use(protect);

router.get('/config', getConfig);
router.post('/config', saveConfig);
router.delete('/config', clearConfig);
router.post('/test-connection', testConnection);

// In-memory media upload & direct stream dispatch (field name: 'file')
router.post('/dispatch', memoryUpload.single('file'), dispatchMedia);

module.exports = router;
