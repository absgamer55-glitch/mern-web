const mongoose = require('mongoose');
// FAQ questions and simple pages, edited in Admin > FAQ & pages.
module.exports = mongoose.model('Content', new mongoose.Schema({
  type: { type: String, enum: ['faq', 'page'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  slug: { type: String, default: '' },
  body: { type: String, required: true, maxlength: 20000 },
  order: { type: Number, default: 0 },
  published: { type: Boolean, default: true },
}, { timestamps: true }));
