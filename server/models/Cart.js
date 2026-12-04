const mongoose = require('mongoose');
// One cart per signed-in customer. Only ids and quantities are stored;
// names and prices are always read from the product itself.
const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        qty: { type: Number, default: 1, min: 1 },
      },
    ],
  },
  { timestamps: true }
);
module.exports = mongoose.model('Cart', cartSchema);
