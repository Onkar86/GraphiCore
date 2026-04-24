const mongoose = require('mongoose');

const revisionNoteSchema = new mongoose.Schema({
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  note:        { type: String },
  createdAt:   { type: Date, default: Date.now },
});

const messageSchema = new mongoose.Schema({
  sender:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role:      { type: String, enum: ['buyer', 'designer', 'admin'], required: true },
  text:      { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});


const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },
    designer: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },
    product: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'Product',
      required: true,
    },

    // ── Financials ──────────────────────────────────────────────────────────
    amount:   { type: Number, required: true }, // in paise (INR minor unit)
    currency: { type: String, default: 'INR' },

    // ── Razorpay ─────────────────────────────────────────────────────────────
    razorpayOrderId:   { type: String, sparse: true },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, default: null },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type:    String,
      enum:    ['pending', 'paid', 'in_progress', 'delivered', 'completed', 'disputed', 'refunded'],
      default: 'pending',
    },

    // ── Files ─────────────────────────────────────────────────────────────────
    requirementKey:  { type: String, default: null }, // S3 key uploaded by buyer
    deliveryKeys:    [{ type: String }],              // S3 keys uploaded by designer
    requirementNote: { type: String, default: '' },

    // ── Revisions ─────────────────────────────────────────────────────────────
    revisions: {
      count: { type: Number, default: 0 },
      max:   { type: Number, default: 0 }, // from product.revisionsMax
      notes: [revisionNoteSchema],
    },

    // ── Dates ─────────────────────────────────────────────────────────────────
    deadline:    { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },

    // ── Communication ─────────────────────────────────────────────────────────
    messages: [messageSchema],
  },
  { timestamps: true }
);

// Indexes for common queries
orderSchema.index({ buyer: 1, status: 1 });
orderSchema.index({ designer: 1, status: 1 });
orderSchema.index({ razorpayOrderId: 1 });

module.exports = mongoose.model('Order', orderSchema);
