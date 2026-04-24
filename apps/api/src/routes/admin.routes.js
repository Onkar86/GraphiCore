const express = require('express');
const {
  getStats, getUsers, updateUser,
  getAdminProducts, approveProduct,
  getAdminOrders, updateOrderStatus,
  createCategory, getCategories,
} = require('../controllers/admin.controller');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// All admin routes: must be authenticated AND admin role
router.use(protect, requireRole('admin'));

// Dashboard
router.get('/stats', getStats);

// Users
router.get('/users',      getUsers);
router.put('/users/:id',  updateUser);

// Products
router.get('/products',            getAdminProducts);
router.put('/products/:id/status', approveProduct);

// Orders
router.get('/orders',           getAdminOrders);
router.put('/orders/:id/status', updateOrderStatus);

// Categories (admin create)
router.post('/categories', createCategory);
router.get('/categories',  getCategories);

module.exports = router;
