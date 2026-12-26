const mongoose = require('mongoose');
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    family: { type: String, enum: ['Woody', 'Floral', 'Citrus', 'Amber', 'Fresh'], default: 'Woody' },
    description: { type: String, default: '' },
    top: { type: String, default: '' },
    heart: { type: String, default: '' },
    base: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: 0, min: 0 }, // previous price, shown crossed out when higher than price
    size: { type: Number, default: 50 },
    concentration: { type: String, default: 'EDP', trim: true },
    longevity: { type: String, default: '', trim: true }, // e.g. "6-8 hours"; empty = no badge
    costPrice: { type: Number, default: 0, min: 0 }, // what one bottle costs the shop (admin only, used for profit)
    sku: { type: String, default: '', trim: true },
    weight: { type: Number, default: 300, min: 1 }, // packed weight of one bottle in grams (sent to the courier)
    stock: { type: Number, default: 0, min: 0 }, // for a bundle pack this is ignored: see stock.js
    color: { type: String, default: '#B8791F' },
    image: { type: String, default: '' },
    images: { type: [String], default: [], validate: [(arr) => arr.length <= 4, 'Up to 4 photos per fragrance'] },
    featured: { type: Boolean, default: false },
    deliveryFee: { type: Number, default: null, min: 0 }, // Rs. for this fragrance; empty = use the store's default charge
    isBundle: { type: Boolean, default: false }, // a bundle pack: sold as one item at its own price
    bundleItems: { type: [{ _id: false, product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, name: String }], default: [] }, // the perfumes inside
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
productSchema.index({ createdAt: -1 });
productSchema.index({ family: 1, createdAt: -1 });
productSchema.index({ featured: 1 });
module.exports = mongoose.model('Product', productSchema);
