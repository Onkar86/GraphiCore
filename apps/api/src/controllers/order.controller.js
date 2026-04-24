const Order   = require('../models/Order');
const Product = require('../models/Product');
const Review  = require('../models/Review');
const { createRazorpayOrder, verifyPaymentSignature } = require('../services/razorpay.service');
const { getPresignedGetUrl } = require('../services/s3.service');

// ── Create Order (initiate payment) ──────────────────────────────────────────
const createOrder = async (req, res) => {
  const { productId, requirementNote } = req.body;

  const product = await Product.findById(productId)
    .populate('designer', '_id name');

  if (!product || !product.isActive || product.status !== 'approved') {
    return res.status(404).json({ success: false, message: 'Product not found or not available.' });
  }

  if (product.designer._id.toString() === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot buy your own product.' });
  }

  const effectivePrice = product.discountPrice ?? product.price;
  const amountPaise    = Math.round(effectivePrice * 100); // Razorpay uses paise

  // Create DB order first (to get receipt ID)
  const order = await Order.create({
    buyer:   req.user.id,
    designer: product.designer._id,
    product:  product._id,
    amount:   amountPaise,
    currency: 'INR',
    status:   'pending',
    requirementNote: requirementNote || '',
    revisions: { max: product.revisionsMax || 0 },
    deadline: product.deliveryDays
      ? new Date(Date.now() + product.deliveryDays * 24 * 60 * 60 * 1000)
      : null,
  });

  // Create Razorpay order
  const rzpOrder = await createRazorpayOrder(amountPaise, 'INR', order._id.toString());

  // Save Razorpay order ID
  order.razorpayOrderId = rzpOrder.id;
  await order.save();

  return res.status(201).json({
    success: true,
    data: {
      orderId: order._id,
      razorpayOrderId: rzpOrder.id,
      amount: amountPaise,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
      productName: product.title,
    },
  });
};

// ── Verify Payment & Mark Paid ────────────────────────────────────────────────
const verifyPayment = async (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  if (!verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    return res.status(400).json({ success: false, message: 'Payment signature verification failed.' });
  }

  const order = await Order.findOne({ _id: orderId, buyer: req.user.id });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  order.razorpayPaymentId = razorpayPaymentId;
  order.razorpaySignature = razorpaySignature;
  order.status = order.product?.type === 'template' ? 'completed' : 'paid';
  await order.save();

  // For templates: increment download count
  await Product.findByIdAndUpdate(order.product, { $inc: { 'stats.downloads': 1 } });

  return res.json({ success: true, message: 'Payment verified. Order confirmed.', data: { order } });
};

// ── Get User Orders ────────────────────────────────────────────────────────────
const getMyOrders = async (req, res) => {
  const { role } = req.user;
  const filter   = role === 'designer'
    ? { designer: req.user.id }
    : { buyer: req.user.id };

  const orders = await Order.find(filter)
    .populate('product', 'title thumbnails type price')
    .populate(role === 'designer' ? 'buyer' : 'designer', 'name avatar')
    .sort('-createdAt');

  return res.json({ success: true, data: { orders } });
};

// ── Get Single Order ───────────────────────────────────────────────────────────
const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('product', 'title thumbnails type price deliveryDays revisionsMax')
    .populate('buyer',    'name avatar email')
    .populate('designer', 'name avatar email')
    .populate('messages.sender', 'name avatar role');

  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  // Security: only buyer, designer, or admin can view
  const userId = req.user.id;
  if (
    order.buyer._id.toString()    !== userId &&
    order.designer._id.toString() !== userId &&
    req.user.role !== 'admin'
  ) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  return res.json({ success: true, data: { order } });
};

// ── Upload Requirement File (buyer) ───────────────────────────────────────────
const uploadRequirement = async (req, res) => {
  const { requirementKey } = req.body;
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user.id });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (!['paid', 'in_progress'].includes(order.status)) {
    return res.status(400).json({ success: false, message: 'Cannot upload requirement at this stage.' });
  }

  order.requirementKey = requirementKey;
  order.status = 'in_progress';
  await order.save();

  return res.json({ success: true, message: 'Requirement uploaded.', data: { order } });
};

// ── Deliver Order (designer) ───────────────────────────────────────────────────
const deliverOrder = async (req, res) => {
  const { deliveryKeys } = req.body; // array of S3 keys
  const order = await Order.findOne({ _id: req.params.id, designer: req.user.id });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (!['paid', 'in_progress'].includes(order.status)) {
    return res.status(400).json({ success: false, message: 'Cannot deliver at this stage.' });
  }

  order.deliveryKeys  = deliveryKeys;
  order.status        = 'delivered';
  order.deliveredAt   = new Date();
  await order.save();

  return res.json({ success: true, message: 'Order delivered.', data: { order } });
};

// ── Complete Order (buyer) ─────────────────────────────────────────────────────
const completeOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user.id });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (order.status !== 'delivered') {
    return res.status(400).json({ success: false, message: 'Order is not in delivered state.' });
  }

  order.status      = 'completed';
  order.completedAt = new Date();
  await order.save();

  return res.json({ success: true, message: 'Order marked as completed.', data: { order } });
};

// ── Request Revision (buyer) ───────────────────────────────────────────────────
const requestRevision = async (req, res) => {
  const { note } = req.body;
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user.id });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (order.status !== 'delivered') {
    return res.status(400).json({ success: false, message: 'Can only request revision on delivered order.' });
  }
  if (order.revisions.count >= order.revisions.max) {
    return res.status(400).json({ success: false, message: 'Maximum revisions reached.' });
  }

  order.revisions.count += 1;
  order.revisions.notes.push({ requestedBy: req.user.id, note });
  order.status = 'in_progress';
  await order.save();

  return res.json({ success: true, message: 'Revision requested.', data: { order } });
};

// ── Download Secure File (buyer) ───────────────────────────────────────────────
const downloadFile = async (req, res) => {
  const { orderId, type } = req.params; // type: 'deliverable' | 'delivery'

  const order = await Order.findById(orderId).populate('product');
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  if (order.buyer.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  if (!['paid', 'delivered', 'completed'].includes(order.status)) {
    return res.status(403).json({ success: false, message: 'Payment required to download.' });
  }

  let key;
  if (type === 'deliverable') {
    // Template instant download
    key = order.product.deliverableKey;
  } else if (type === 'delivery') {
    // Service delivery files (returns all as signed URLs)
    const urls = await Promise.all(order.deliveryKeys.map((k) => getPresignedGetUrl(k, 300)));
    return res.json({ success: true, data: { downloadUrls: urls } });
  }

  if (!key) return res.status(404).json({ success: false, message: 'No file to download.' });

  const downloadUrl = await getPresignedGetUrl(key, 300);
  return res.json({ success: true, data: { downloadUrl } });
};

// ── Submit Review ──────────────────────────────────────────────────────────────
const submitReview = async (req, res) => {
  const { rating, comment } = req.body;
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user.id, status: 'completed' });
  if (!order) return res.status(404).json({ success: false, message: 'Completed order not found.' });

  const existing = await Review.findOne({ order: order._id });
  if (existing) return res.status(400).json({ success: false, message: 'Already reviewed.' });

  const review = await Review.create({
    order:    order._id,
    reviewer: req.user.id,
    product:  order.product,
    rating,
    comment,
  });

  return res.status(201).json({ success: true, data: { review } });
};

// ── Add Chat Message ───────────────────────────────────────────────────────────
const addMessage = async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ success: false, message: 'Message text is required.' });
  }

  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

  const userId = req.user.id;
  if (order.buyer.toString() !== userId && order.designer.toString() !== userId && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized to participate in this conversation.' });
  }

  const newMessage = {
    sender: userId,
    role:   req.user.role,
    text:   text.trim(),
  };

  order.messages.push(newMessage);
  await order.save();

  // Populate the sender of exactly this new message before returning
  await order.populate({
    path: 'messages.sender',
    select: 'name avatar role'
  });

  const savedMessage = order.messages[order.messages.length - 1];

  return res.status(201).json({ success: true, data: { message: savedMessage } });
};

module.exports = {
  createOrder, verifyPayment, getMyOrders, getOrder,
  uploadRequirement, deliverOrder, completeOrder, requestRevision,
  downloadFile, submitReview, addMessage,
};
