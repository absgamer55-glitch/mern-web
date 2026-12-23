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
      },
    ],
    subtotal: { type: Number }, // the fragrances only
    deliveryFee: { type: Number, default: 0 }, // delivery charged on this order (0 = free)
    total: { type: Number, required: true }, // subtotal + deliveryFee: what the customer pays
    shipping: { name: String, phone: String, address: String, city: String },
    status: { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'], default: 'pending' },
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
    cancelReason: { type: String, default: '' }, // why the customer cancelled
    cancelNote: { type: String, default: '' },
    cancelledBy: { type: String, default: '' }, // 'customer' when they cancelled it themselves
    cancelledAt: Date,
    bookingAttempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Order', orderSchema);
