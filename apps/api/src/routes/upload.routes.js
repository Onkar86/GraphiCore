const express  = require('express');
const { protect } = require('../middleware/auth');
const { getPresignedUrl } = require('../controllers/upload.controller');

const router = express.Router();

// All upload routes require authentication
router.post('/presigned', protect, getPresignedUrl);

module.exports = router;
