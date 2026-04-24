const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    order: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Order',
      required: true,
      unique:   true, // one review per order
    },
    reviewer: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },
    product: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Product',
      required: true,
    },
    rating: {
      type:     Number,
      required: true,
      min:      1,
      max:      5,
    },
    comment: {
      type:      String,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

// After save: update product's rating averages
reviewSchema.statics.updateProductRating = async function (productId) {
  const stats = await this.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id:    '$product',
        avgRating: { $avg: '$rating' },
        count:     { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await mongoose.model('Product').findByIdAndUpdate(productId, {
      'stats.rating':      Math.round(stats[0].avgRating * 10) / 10,
      'stats.reviewCount': stats[0].count,
    });
  }
};

reviewSchema.post('save', async function () {
  await this.constructor.updateProductRating(this.product);
});

module.exports = mongoose.model('Review', reviewSchema);
