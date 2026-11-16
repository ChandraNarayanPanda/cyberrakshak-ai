const mongoose = require('mongoose');
const User = require('../models/User');
const Analysis = require('../models/Analysis');
const Feedback = require('../models/Feedback');
const CommunityReport = require('../models/CommunityReport');
const AuditLog = require('../models/AuditLog');
const { cleanText } = require('../utils/indicators');

const VIEWS = {
  pending: { filter: { status: 'pending' }, sort: { createdAt: 1 } },
  disputed: { filter: { status: 'approved', 'disputes.0': { $exists: true } }, sort: { createdAt: 1 } },
  reviewed: { filter: { status: { $in: ['approved', 'rejected', 'removed'] } }, sort: { reviewedAt: -1 } },
};

// What each action may be applied to, and what it does.
const ACTIONS = {
  approve: { from: ['pending'], to: 'approved' },
  reject: { from: ['pending'], to: 'rejected' },
  remove: { from: ['pending', 'approved'], to: 'removed' },
  dismiss_disputes: { from: ['approved'], to: null },
};

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));

function toItem(d) {
  return {
    id: d._id,
    category: d.category,
    indicatorType: d.indicatorType,
    display: d.display,
    description: d.description,
    reportCount: d.reportCount,
    status: d.status,
    createdAt: d.createdAt,
    reviewedAt: d.reviewedAt || null,
    moderationNote: d.moderationNote || '',
    // Reasons only. Who sent a request is not shown.
    disputes: (d.disputes || []).map((x) => ({ reason: x.reason, createdAt: x.createdAt })),
  };
}

async function stats(req, res) {
  const [users, analyses, reportsByStatus, disputed, feedbackByRating, mistakes] = await Promise.all([
    User.countDocuments(),
    Analysis.countDocuments(),
    CommunityReport.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    CommunityReport.countDocuments({ status: 'approved', 'disputes.0': { $exists: true } }),
    Feedback.aggregate([{ $group: { _id: '$rating', n: { $sum: 1 } } }]),
    Feedback.aggregate([
      { $match: { rating: { $in: ['too_cautious', 'missed_something'] } } },
      { $group: { _id: { type: '$inputType', rating: '$rating' }, n: { $sum: 1 } } },
    ]),
  ]);
  res.json({
    users,
    analyses,
    reports: toMap(reportsByStatus),
    disputed,
    feedback: toMap(feedbackByRating),
    feedbackMistakes: mistakes.map((r) => ({ inputType: (r._id && r._id.type) || 'unknown', rating: r._id.rating, count: r.n })),
  });
}

async function queue(req, res) {
  const view = VIEWS[req.query.view] ? req.query.view : 'pending';
  const { filter, sort } = VIEWS[view];
  const rows = await CommunityReport.find(filter).sort(sort).limit(50).lean();
  res.json({ items: rows.map(toItem) });
}

async function moderate(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Invalid report.' });

  const body = req.body || {};
  const rule = typeof body.action === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, body.action) ? ACTIONS[body.action] : null;
  if (!rule) return res.status(400).json({ error: 'Unknown action.' });
  const note = cleanText(body.note, 200);

  const doc = await CommunityReport.findById(id);
  if (!doc) return res.status(404).json({ error: 'Report not found.' });
  if (!rule.from.includes(doc.status)) {
    return res.status(409).json({ error: `You cannot do that to a report that is ${doc.status}.` });
  }
  if (body.action === 'dismiss_disputes') {
    if (!doc.disputes.length) return res.status(409).json({ error: 'There are no requests to dismiss.' });
    doc.disputes = [];
  } else {
    doc.status = rule.to;
  }
  doc.moderationNote = note;
  doc.reviewedBy = req.user._id;
  doc.reviewedAt = new Date();
  await doc.save();

  await AuditLog.create({ adminId: req.user._id, action: body.action, targetType: 'community_report', targetId: doc._id, note });
  return res.json({ ok: true, status: doc.status });
}

async function audit(req, res) {
  const rows = await AuditLog.find().sort({ createdAt: -1 }).limit(50).populate('adminId', 'displayName').lean();
  res.json({
    items: rows.map((r) => ({
      id: r._id,
      admin: r.adminId && r.adminId.displayName ? r.adminId.displayName : 'system',
      action: r.action,
      targetType: r.targetType,
      note: r.note || '',
      createdAt: r.createdAt,
    })),
  });
}

module.exports = { stats, queue, moderate, audit };
