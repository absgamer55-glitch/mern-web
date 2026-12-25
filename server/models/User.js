const mongoose = require('mongoose');
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    // Email offers: only true when the customer ticked the box themselves (never ticked for them).
    marketingOptIn: { type: Boolean, default: false, index: true },
    marketingOptInAt: { type: Date, default: null },
    resetTokenHash: { type: String, default: '', index: true }, // sha256 of the emailed reset link token
    resetExpires: { type: Date, default: null },
    unsubscribeToken: { type: String, default: '', index: true }, // lets the "Unsubscribe" link in each email work without signing in
  },
  { timestamps: true }
);
module.exports = mongoose.model('User', userSchema);
