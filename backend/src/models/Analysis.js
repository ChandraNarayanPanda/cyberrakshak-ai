const mongoose = require('mongoose');

const findingSchema = new mongoose.Schema(
  {
    ruleId: String,
    title: String,
    category: String,
    severity: String,
    evidence: [String],
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
  inputType: { type: String, enum: ['text', 'url', 'job', 'qr', 'screenshot'], required: true },
  riskLabel: { type: String, required: true },
  categories: [String],
  findings: [findingSchema],
  engineVersion: String,
  mlModel: String,
  createdAt: { type: Date, default: Date.now },
  // Auto-delete after 30 days (MongoDB TTL index)
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    index: { expires: 0 },
  },
});

module.exports = mongoose.model('Analysis', analysisSchema);



