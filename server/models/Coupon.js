const mongoose = require('mongoose');

// A discount code the customer types in the cart.
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['percent', 'fixed', 'freeship'], required: true },
    value: { type: Number, default: 0, min: 0 }, // percent (1-100) or Rs. off; unused for free shipping
    minOrder: { type: Number, default: 0, min: 0 }, // smallest order total (before delivery) that can use it
    expiresAt: { type: Date, default: null },
    usageLimit: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Works out what a coupon gives on an order of `subtotal` Rs. Returns { ok, message, discount, freeShipping }.
couponSchema.methods.evaluate = function evaluate(subtotal) {
  if (!this.active) return { ok: false, message: 'This coupon is not active' };
  if (this.expiresAt && this.expiresAt < new Date()) return { ok: false, message: 'This coupon has expired' };
  if (this.usageLimit > 0 && this.usedCount >= this.usageLimit) return { ok: false, message: 'This coupon has been fully used' };
  if (subtotal < this.minOrder) return { ok: false, message: `Add items worth Rs. ${this.minOrder.toLocaleString('en-PK')} or more to use this coupon` };
  if (this.type === 'freeship') return { ok: true, discount: 0, freeShipping: true };
  const off = this.type === 'percent' ? Math.round((subtotal * this.value) / 100) : this.value;
  return { ok: true, discount: Math.min(off, subtotal), freeShipping: false };
};

module.exports = mongoose.model('Coupon', couponSchema);
