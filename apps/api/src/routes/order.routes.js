const express = require('express');
const {
  createOrder, verifyPayment, getMyOrders, getOrder,
  uploadRequirement, deliverOrder, completeOrder, requestRevision,
  downloadFile, submitReview, addMessage,
} = require('../controllers/order.controller');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// All order routes require auth
router.use(protect);

router.get('/',              getMyOrders);
router.post('/',             requireRole('buyer'), createOrder);
router.post('/verify',       requireRole('buyer'), verifyPayment);
router.get('/:id',           getOrder);

// Buyer actions
router.post('/:id/requirement', requireRole('buyer'), uploadRequirement);
router.post('/:id/complete',    requireRole('buyer'), completeOrder);
router.post('/:id/revision',    requireRole('buyer'), requestRevision);
router.post('/:id/review',      requireRole('buyer'), submitReview);

// Buyer downloads
router.get('/:orderId/download/:type', requireRole('buyer', 'admin'), downloadFile);

// Designer actions
router.post('/:id/deliver', requireRole('designer'), deliverOrder);

// Communication (Buyer & Designer)
router.post('/:id/message', requireRole('buyer', 'designer', 'admin'), addMessage);

module.exports = router;
