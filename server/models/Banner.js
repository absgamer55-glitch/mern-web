const mongoose = require('mongoose');
// Offers shown on the home page and in the top strip. Managed in Admin > Banners.
const bannerSchema = new mongoose.Schema(
  {
    placement: { type: String, enum: ['strip', 'hero', 'tile'], default: 'tile' }, // top strip, big home slide, or offer tile
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subtitle: { type: String, default: '', trim: true, maxlength: 240 },
    eyebrow: { type: String, default: '', trim: true, maxlength: 60 },
    cta: { type: String, default: '', trim: true, maxlength: 40 },
    link: { type: String, default: '', trim: true, maxlength: 300 },
    image: { type: String, default: '' },
    hasImage: { type: Boolean, default: false },
    tone: { type: String, enum: ['cream', 'plum', 'dark', 'gold'], default: 'plum' },
    sort: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    endsAt: { type: Date, default: null }, // optional: the offer hides itself after this time
  },
  { timestamps: true }
);
module.exports = mongoose.model('Banner', bannerSchema);
