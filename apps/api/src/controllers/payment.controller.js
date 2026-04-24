const Order = require('../models/Order');
const { verifyWebhookSignature } = require('../services/razorpay.service');

/**
 * POST /api/payments/webhook
 * Razorpay sends events here asynchronously.
 * Raw body is used for signature verification (configured in app.js).
 */
const handleWebhook = async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody   = req.body; // raw Buffer (see app.js)

  if (!verifyWebhookSignature(rawBody, signature)) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString());
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid JSON body.' });
  }

  const { event: eventName, payload } = event;

  if (eventName === 'payment.captured') {
    const payment = payload.payment.entity;
    await Order.findOneAndUpdate(
      { razorpayOrderId: payment.order_id },
      { razorpayPaymentId: payment.id, status: 'paid' }
    );
  }

  if (eventName === 'payment.failed') {
    const payment = payload.payment.entity;
    await Order.findOneAndUpdate(
      { razorpayOrderId: payment.order_id },
      { status: 'pending' }
    );
  }

  if (eventName === 'refund.created') {
    const refund = payload.refund.entity;
    await Order.findOneAndUpdate(
      { razorpayPaymentId: refund.payment_id },
      { status: 'refunded' }
    );
  }

  return res.json({ success: true });
};

module.exports = { handleWebhook };
