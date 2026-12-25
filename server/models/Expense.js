const mongoose = require('mongoose');

// Money the shop spent that is not the price of the perfume itself. Entered by the admin.
const expenseSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, default: Date.now },
    category: { type: String, enum: ['packaging', 'shipping', 'advertising', 'other'], required: true },
    amount: { type: Number, required: true, min: 0 },
    note: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
