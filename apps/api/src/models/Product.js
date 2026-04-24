const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    title: {
      type:      String,
      required:  [true, 'Title is required'],
      trim:      true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type:     String,
      required: [true, 'Description is required'],
    },
    shortDescription: {
      type:      String,
      maxlength: 200,
    },
    price: {
      type:     Number,
      required: [true, 'Price is required'],
      min:      [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type:    Number,
      default: null,
    },
    category: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Category',
      required: true,
    },
    tags: [{ type: String, lowercase: true, trim: true }],

    // S3 public URLs for thumbnails shown on listing page
    thumbnails: [{ type: String }],

    // Watermarked preview file S3 URL (public)
    previewFile: { type: String, default: null },

    // Actual deliverable — stored as S3 key (NEVER exposed publicly)
    deliverableKey: { type: String, default: null },

    type: {
      type:    String,
      enum:    ['template', 'service'],
      default: 'template',
    },

    designer: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },

    stats: {
      downloads:   { type: Number, default: 0 },
      views:       { type: Number, default: 0 },
      rating:      { type: Number, default: 0, min: 0, max: 5 },
      reviewCount: { type: Number, default: 0 },
    },

    // Service-specific fields
    deliveryDays:  { type: Number, default: null },  // for services
    revisionsMax:  { type: Number, default: 0 },

    // Admin approval
    status: {
      type:    String,
      enum:    ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    isFeatured: { type: Boolean, default: false },
    isActive:   { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Indexes for fast filtering
productSchema.index({ category: 1, type: 1, status: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ 'stats.rating': -1 });
productSchema.index({ price: 1 });
productSchema.index({ designer: 1 });

// Virtual: effective price
productSchema.virtual('effectivePrice').get(function () {
  return this.discountPrice !== null ? this.discountPrice : this.price;
});

module.exports = mongoose.model('Product', productSchema);
