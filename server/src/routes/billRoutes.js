const express = require('express');
const router = express.Router();
const billController = require('../controllers/billController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createBillSchema,
  updateBillSchema,
  payBillSchema,
} = require('../validators/billValidator');

// All bill routes require authentication and are scoped to req.user._id
router.use(protect);

router.get('/summary', billController.getBillsSummary);
router.get('/', billController.getBills);
router.post('/', validate(createBillSchema), billController.createBill);
router.put('/:id', validate(updateBillSchema), billController.updateBill);
router.delete('/:id', billController.deleteBill);
router.patch('/:id/pay', validate(payBillSchema), billController.payBill);

module.exports = router;
