const mongoose = require('mongoose');
// One email sent to everyone who ticked the box. Kept so the admin can see how it went.
const campaignSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true },
    message: { type: String, required: true },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    total: { type: Number, default: 0 },
    sent: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    errors: { type: [String], default: [] },
    status: { type: String, enum: ['sending', 'done', 'failed', 'interrupted'], default: 'sending' },
    finishedAt: Date,
  },
  { timestamps: true }
);
module.exports = mongoose.model('Campaign', campaignSchema);
