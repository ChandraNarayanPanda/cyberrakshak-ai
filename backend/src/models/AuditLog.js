const mongoose = require('mongoose');

// Records security-relevant admin actions. It holds no report content or personal data.
const auditSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  action: { type: String, required: true, maxlength: 40 },
  targetType: { type: String, maxlength: 40 },
  targetId: { type: mongoose.Schema.Types.ObjectId },
  note: { type: String, maxlength: 200, default: '' },
  createdAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model('AuditLog', auditSchema);
