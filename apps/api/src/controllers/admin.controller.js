const User    = require('../models/User');
const Product = require('../models/Product');
const Order   = require('../models/Order');
const Category = require('../models/Category');

// ── Dashboard Stats ────────────────────────────────────────────────────────────
const getStats = async (req, res) => {
  const [
    totalUsers, totalDesigners, totalBuyers,
    totalProducts, pendingProducts,
    totalOrders, completedOrders,
    revenueResult,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'designer' }),
    User.countDocuments({ role: 'buyer' }),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ status: 'pending' }),
    Order.countDocuments(),
    Order.countDocuments({ status: 'completed' }),
    Order.aggregate([
      { $match: { status: { $in: ['paid', 'in_progress', 'delivered', 'completed'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const totalRevenuePaise = revenueResult[0]?.total ?? 0;

  return res.json({
    success: true,
    data: {
      users:    { total: totalUsers, designers: totalDesigners, buyers: totalBuyers },
      products: { total: totalProducts, pendingApproval: pendingProducts },
      orders:   { total: totalOrders, completed: completedOrders },
      revenue:  { totalPaise: totalRevenuePaise, totalINR: totalRevenuePaise / 100 },
    },
  });
};

// ── User Management ────────────────────────────────────────────────────────────
const getUsers = async (req, res) => {
  const { page = 1, limit = 20, role, search } = req.query;
  const filter = {};
  if (role)   filter.role = role;
  if (search) filter.$or = [
    { name:  { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];

  const total = await User.countDocuments(filter);
  const users = await User.find(filter)
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  return res.json({
    success: true,
    data: { users, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } },
  });
};

const updateUser = async (req, res) => {
  const { isActive, role } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive, role },
    { new: true, runValidators: true }
  );
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  return res.json({ success: true, data: { user } });
};

// ── Product Management ─────────────────────────────────────────────────────────
const getAdminProducts = async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate('designer', 'name email')
    .populate('category', 'name')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .select('-deliverableKey');

  return res.json({
    success: true,
    data: { products, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } },
  });
};

const approveProduct = async (req, res) => {
  const { status, reason } = req.body; // status: 'approved' | 'rejected'
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  return res.json({ success: true, message: `Product ${status}.`, data: { product } });
};

// ── Order Management ───────────────────────────────────────────────────────────
const getAdminOrders = async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .populate('buyer',    'name email')
    .populate('designer', 'name email')
    .populate('product',  'title price')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  return res.json({
    success: true,
    data: { orders, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } },
  });
};

const updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  return res.json({ success: true, data: { order } });
};

// ── Category Management ────────────────────────────────────────────────────────
const createCategory = async (req, res) => {
  const { name, slug, description, icon } = req.body;
  const category = await Category.create({ name, slug, description, icon });
  return res.status(201).json({ success: true, data: { category } });
};

const getCategories = async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort('name');
  return res.json({ success: true, data: { categories } });
};

module.exports = {
  getStats, getUsers, updateUser,
  getAdminProducts, approveProduct,
  getAdminOrders, updateOrderStatus,
  createCategory, getCategories,
};
