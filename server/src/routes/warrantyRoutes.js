const express = require('express');
const router = express.Router();
const warrantyController = require('../controllers/warrantyController');
const { protect } = require('../middleware/auth');

router.use(protect);

// Metrics & Alerts
router.get('/metrics', warrantyController.getMetrics);
router.get('/alerts', warrantyController.getExpiringAlerts);
router.get('/export/csv', warrantyController.exportInventoryCsv);

// Product Asset CRUD
router.get('/', warrantyController.getProducts);
router.post('/', warrantyController.createProduct);
router.get('/:id', warrantyController.getProductById);
router.put('/:id', warrantyController.updateProduct);
router.delete('/:id', warrantyController.deleteProduct);

// Service & Claim Management
router.post('/:id/claims', warrantyController.addServiceClaim);
router.put('/:id/claims/:claimId', warrantyController.updateServiceClaim);

module.exports = router;
