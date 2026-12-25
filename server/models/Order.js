const mongoose = require('mongoose');
const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        price: Number,
        qty: Number,
        weight: Number, // grams per bottle at the time of the order
        cost: Number, // what one bottle cost the shop at the time of the order (for profit)
      },
    ],
    subtotal: { type: Number }, // the fragrances only
    deliveryFee: { type: Number, default: 0 }, // delivery charged on this order (0 = free)
    total: { type: Number, required: true }, // subtotal + deliveryFee: what the customer pays
    shipping: { name: String, phone: String, address: String, city: String, province: String },
    coupon: { type: String, default: '' }, // code used on this order
    discount: { type: Number, default: 0, min: 0 }, // Rs. taken off the items by the coupon
    status: { type: String, enum: ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'], default: 'pending' },
    paymentMethod: { type: String, enum: ['cod', 'easypaisa', 'jazzcash', 'card', 'paypro'], default: 'cod' },
    paymentStatus: { type: String, enum: ['unpaid', 'awaiting_verification', 'paid', 'failed'], default: 'unpaid' },
    transactionId: { type: String, default: '' },
    payerNumber: { type: String, default: '' },
    paymentRef: { type: String, default: '' },
    courier: { type: String, default: '' },
    carrier: { type: String, default: '' }, // the courier company Insta World handed the parcel to
    trackingNumber: { type: String, default: '' },
    trackingEvents: [
      {
        status: String,
        message: String,
        location: String,
        at: { type: Date, default: Date.now },
        ref: String, // lets us tell the courier's own entries from ours
      },
    ],
    courierStatus: { type: String, default: '' }, // the courier's latest status, e.g. IN_TRANSIT
    trackingSyncedAt: Date,
    stockRestored: { type: Boolean, default: false }, // stock already went back (cancelled or returned), so it is never added twice
    purchaseSent: { type: Boolean, default: false }, // the Purchase event reached Meta (Conversions API)
    cancelReason: { type: String, default: '' }, // why the customer cancelled
    cancelNote: { type: String, default: '' },
    cancelledBy: { type: String, default: '' }, // 'customer' when they cancelled it themselves
    cancelledAt: Date,
    bookingAttempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Order', orderSchema);
