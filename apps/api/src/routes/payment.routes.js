const express = require('express');
const { handleWebhook } = require('../controllers/payment.controller');

const router = express.Router();

// Raw body is handled in app.js for this specific path
router.post('/webhook', handleWebhook);

module.exports = router;
