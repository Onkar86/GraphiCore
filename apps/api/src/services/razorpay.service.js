const Razorpay = require('razorpay');
const crypto   = require('crypto');

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * Create a Razorpay order.
 * @param {number} amount   - Amount in PAISE (rupees × 100)
 * @param {string} currency - Default 'INR'
 * @param {string} receipt  - Unique receipt ID (order._id.toString())
 */
const createRazorpayOrder = async (amount, currency = 'INR', receipt) => {
  return razorpay.orders.create({ amount, currency, receipt });
};

/**
 * Verify Razorpay payment signature.
 * MUST be done server-side before marking order as paid.
 *
 * Signature = HMAC-SHA256(razorpayOrderId + "|" + razorpayPaymentId, KEY_SECRET)
 */
const verifyPaymentSignature = (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  const body      = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected  = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === razorpaySignature;
};

/**
 * Verify Razorpay webhook signature.
 * Signature = HMAC-SHA256(rawBody, WEBHOOK_SECRET)
 */
const verifyWebhookSignature = (rawBody, signature) => {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
};

module.exports = { createRazorpayOrder, verifyPaymentSignature, verifyWebhookSignature };
