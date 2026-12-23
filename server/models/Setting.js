const mongoose = require('mongoose');
// Store-wide settings the admin can change (one document). Delivery charge lives here.
const settingSchema = new mongoose.Schema({
  key: { type: String, default: 'store', unique: true },
  freeDelivery: { type: Boolean, default: true }, // true = customers pay nothing for delivery
  deliveryFee: { type: Number, default: 0, min: 0 }, // Rs. charged per order when delivery is not free
  whatsapp: { type: String, default: '' }, // support number for the WhatsApp button, digits with country code
  freeOver: { type: Number, default: 0, min: 0 }, // orders of this amount or more get free delivery (0 = off)
}, { timestamps: true });

settingSchema.statics.store = function store() {
  return this.findOneAndUpdate({ key: 'store' }, { $setOnInsert: { key: 'store' } }, { upsert: true, new: true, setDefaultsOnInsert: true });
};
// What a customer actually pays for delivery right now.
settingSchema.statics.feeOf = (s) => (s.freeDelivery ? 0 : Math.max(0, Number(s.deliveryFee) || 0));

module.exports = mongoose.model('Setting', settingSchema);
