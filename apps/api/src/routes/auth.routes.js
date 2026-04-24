const express = require('express');
const { body } = require('express-validator');
const {
  register, login, refresh, logout, getMe, updateProfile
} = require('../controllers/auth.controller');
const { protect }    = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Validation rules
const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['buyer', 'designer']),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

// Public routes (with auth rate limiter)
router.post('/register', authLimiter, registerValidation, register);
router.post('/login',    authLimiter, loginValidation,    login);
router.post('/refresh',  refresh);

// Protected routes
router.post('/logout',        protect, logout);
router.get('/me',             protect, getMe);
router.put('/profile',        protect, updateProfile);

module.exports = router;
