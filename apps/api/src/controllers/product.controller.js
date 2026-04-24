const Product  = require('../models/Product');
const Review   = require('../models/Review');
const { validationResult } = require('express-validator');

// ── List Products (public) ────────────────────────────────────────────────────
const getProducts = async (req, res) => {
  const {
    page = 1, limit = 12,
    category, type, minPrice, maxPrice,
    sort = '-createdAt', search, tag,
  } = req.query;

  const filter = { status: 'approved', isActive: true };

  if (category) filter.category = category;
  if (type)     filter.type     = type;
  if (tag)      filter.tags     = { $in: [tag.toLowerCase()] };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (search) {
    filter.$text = { $search: search };
  }

  const skip  = (Number(page) - 1) * Number(limit);
  const total = await Product.countDocuments(filter);

  const products = await Product.find(filter)
    .populate('designer', 'name avatar')
    .populate('category', 'name slug')
    .sort(sort)
    .skip(skip)
    .limit(Number(limit))
    .select('-deliverableKey'); // never expose deliverable key in listing

  return res.json({
    success: true,
    data: {
      products,
      pagination: {
        total, page: Number(page), limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    },
  });
};

// ── Get Single Product (public) ────────────────────────────────────────────────
const getProduct = async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id, status: 'approved', isActive: true,
  })
    .populate('designer', 'name avatar bio portfolio')
    .populate('category', 'name slug')
    .select('-deliverableKey');

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  // Increment view count (fire-and-forget)
  Product.findByIdAndUpdate(product._id, { $inc: { 'stats.views': 1 } }).exec();

  // Fetch reviews
  const reviews = await Review.find({ product: product._id })
    .populate('reviewer', 'name avatar')
    .sort('-createdAt')
    .limit(10);

  return res.json({ success: true, data: { product, reviews } });
};

// ── Create Product (designer) ──────────────────────────────────────────────────
const createProduct = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const {
    title, description, shortDescription, price, discountPrice,
    category, tags, thumbnails, previewFile, deliverableKey,
    type, deliveryDays, revisionsMax,
  } = req.body;

  const product = await Product.create({
    title, description, shortDescription, price, discountPrice,
    category, tags, thumbnails, previewFile, deliverableKey,
    type, deliveryDays, revisionsMax,
    designer: req.user.id,
    status: 'pending', // requires admin approval
  });

  return res.status(201).json({
    success: true,
    message: 'Product submitted for approval.',
    data:    { product },
  });
};

// ── Update Product (designer — only if owner) ──────────────────────────────────
const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  if (product.designer.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  const allowedUpdates = [
    'title', 'description', 'shortDescription', 'price', 'discountPrice',
    'tags', 'thumbnails', 'previewFile', 'deliverableKey',
    'deliveryDays', 'revisionsMax', 'isActive',
  ];

  allowedUpdates.forEach((key) => {
    if (req.body[key] !== undefined) product[key] = req.body[key];
  });

  // Reset to pending if substantive change
  if (['title', 'description', 'price', 'deliverableKey'].some((k) => req.body[k])) {
    product.status = 'pending';
  }

  await product.save();

  return res.json({ success: true, data: { product } });
};

// ── Delete Product (designer or admin) ───────────────────────────────────────
const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  if (product.designer.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  // Soft delete
  product.isActive = false;
  await product.save();

  return res.json({ success: true, message: 'Product removed.' });
};

// ── Get Designer's Own Products ────────────────────────────────────────────────
const getMyProducts = async (req, res) => {
  const products = await Product.find({ designer: req.user.id })
    .populate('category', 'name slug')
    .sort('-createdAt');
  return res.json({ success: true, data: { products } });
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct, getMyProducts };
