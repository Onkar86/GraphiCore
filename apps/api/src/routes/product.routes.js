const express = require('express');
const { body } = require('express-validator');
const {
  getProducts, getProduct, createProduct, updateProduct, deleteProduct, getMyProducts,
} = require('../controllers/product.controller');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

const productValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('category').isMongoId().withMessage('Valid category ID required'),
  body('type').isIn(['template', 'service']).withMessage('Type must be template or service'),
];

// Public
router.get('/',     getProducts);
router.get('/:id',  getProduct);

// Designer + Admin
router.get('/me/listings', protect, requireRole('designer', 'admin'), getMyProducts);
router.post('/',
  protect,
  requireRole('designer', 'admin'),
  productValidation,
  createProduct
);
router.put('/:id',    protect, requireRole('designer', 'admin'), updateProduct);
router.delete('/:id', protect, requireRole('designer', 'admin'), deleteProduct);

module.exports = router;
