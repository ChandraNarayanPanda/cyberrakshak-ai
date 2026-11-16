const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, maxlength: 300 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['phishing_link', 'fake_job', 'impersonation', 'scam_message', 'scam_number', 'payment_request'],
    required: true,
  },
  indicatorType: { type: String, enum: ['url', 'phone', 'upi', 'email'], required: true },
  // Only links are stored in readable form. Phones, UPI IDs and emails exist only as a keyed hash.
  indicatorValue: { type: String, maxlength: 400 },
  indicatorHash: { type: String, required: true, unique: true },
  display: { type: String, maxlength: 400 },
  description: { type: String, maxlength: 500, default: '' },
  reporters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  reportCount: { type: Number, default: 1 },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'removed'], default: 'pending', index: true },
  moderationNote: { type: String, maxlength: 200, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  disputes: [disputeSchema],
  createdAt: { type: Date, default: Date.now, index: true },
});

reportSchema.index({ reporters: 1 });

module.exports = mongoose.model('CommunityReport', reportSchema);
