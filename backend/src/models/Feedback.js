const mongoose = require('mongoose');

const DAY = 24 * 60 * 60 * 1000;

const feedbackSchema = new mongoose.Schema({
  analysisId: { type: mongoose.Schema.Types.ObjectId, ref: 'Analysis', required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  rating: { type: String, enum: ['helpful', 'too_cautious', 'missed_something', 'unclear'], required: true },
  note: { type: String, maxlength: 500, default: '' },
  // Copied from the result, so feedback stays useful after the result itself expires.
  inputType: String,
  riskLabel: String,
  engineVersion: String,
  createdAt: { type: Date, default: Date.now },
  // Auto-delete after 180 days (MongoDB TTL index)
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 180 * DAY),
    index: { expires: 0 },
  },
});

module.exports = mongoose.model('Feedback', feedbackSchema);
