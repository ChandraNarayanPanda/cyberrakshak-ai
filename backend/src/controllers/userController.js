const bcrypt = require('bcryptjs');
const Analysis = require('../models/Analysis');
const Feedback = require('../models/Feedback');
const CommunityReport = require('../models/CommunityReport');
const User = require('../models/User');
const AuthToken = require('../models/AuthToken');
const { clearAuthCookie } = require('../middleware/auth');

const DAY = 24 * 60 * 60 * 1000;
const RETENTION = [7, 30, 90];

function prefsOf(user) {
  const p = user.preferences || {};
  return { retentionDays: p.retentionDays || 30, saveReports: p.saveReports !== false };
}

async function summary(req, res) {
  const uid = req.user._id;
  const fmt = { timeZone: 'Asia/Kolkata' };
  const days = [];
  for (let i = 13; i >= 0; i--) {
    days.push(new Date(Date.now() - i * DAY).toLocaleDateString('en-CA', fmt));
  }

  const [total, last7Days, byRisk, byType, byCategory, daily, recent] = await Promise.all([
    Analysis.countDocuments({ userId: uid }),
    Analysis.countDocuments({ userId: uid, createdAt: { $gte: new Date(Date.now() - 7 * DAY) } }),
    Analysis.aggregate([{ $match: { userId: uid } }, { $group: { _id: '$riskLabel', n: { $sum: 1 } } }]),
    Analysis.aggregate([{ $match: { userId: uid } }, { $group: { _id: '$inputType', n: { $sum: 1 } } }]),
    Analysis.aggregate([
      { $match: { userId: uid } },
      { $unwind: '$categories' },
      { $group: { _id: '$categories', n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 6 },
    ]),
    Analysis.aggregate([
      { $match: { userId: uid, createdAt: { $gte: new Date(Date.now() - 15 * DAY) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } }, n: { $sum: 1 } } },
    ]),
    Analysis.find({ userId: uid }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const dailyMap = toMap(daily);

  res.json({
    total,
    last7Days,
    byRisk: toMap(byRisk),
    byType: toMap(byType),
    byCategory: byCategory.map((r) => ({ name: r._id, count: r.n })),
    daily: days.map((d) => ({ date: d, count: dailyMap[d] || 0 })),
    recent: recent.map((a) => ({
      id: a._id,
      inputType: a.inputType,
      riskLabel: a.riskLabel,
      categories: a.categories,
      findings: (a.findings || []).map((f) => ({ title: f.title, severity: f.severity })),
      createdAt: a.createdAt,
      expiresAt: a.expiresAt,
    })),
    preferences: prefsOf(req.user),
  });
}

async function getPreferences(req, res) {
  res.json({ preferences: prefsOf(req.user) });
}

async function updatePreferences(req, res) {
  const b = req.body || {};
  const update = {};

  if (b.retentionDays !== undefined) {
    const n = Number(b.retentionDays);
    if (!RETENTION.includes(n)) {
      return res.status(400).json({ error: 'Retention must be 7, 30 or 90 days.' });
    }
    update['preferences.retentionDays'] = n;
  }
  if (b.saveReports !== undefined) {
    if (typeof b.saveReports !== 'boolean') {
      return res.status(400).json({ error: 'Invalid value for saving reports.' });
    }
    update['preferences.saveReports'] = b.saveReports;
  }
  if (Object.keys(update).length === 0) {
    return res.status(400).json({ error: 'Nothing to update.' });
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true });
  res.json({ preferences: prefsOf(user) });
}

async function exportData(req, res) {
  const reports = await Analysis.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  const feedback = await Feedback.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  const communityReports = await CommunityReport.find({ reporters: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({
    exportedAt: new Date().toISOString(),
    account: {
      displayName: req.user.displayName,
      email: req.user.email,
      createdAt: req.user.createdAt,
      preferences: prefsOf(req.user),
    },
    feedback: feedback.map((f) => ({ id: f._id, analysisId: f.analysisId, rating: f.rating, note: f.note, createdAt: f.createdAt })),
    communityReports: communityReports.map((r) => ({ id: r._id, category: r.category, type: r.indicatorType, display: r.display, status: r.status, createdAt: r.createdAt })),
    reports: reports.map((a) => ({
      id: a._id,
      inputType: a.inputType,
      riskLabel: a.riskLabel,
      categories: a.categories,
      findings: a.findings,
      engineVersion: a.engineVersion,
      createdAt: a.createdAt,
      expiresAt: a.expiresAt,
    })),
  });
}

async function deleteAllReports(req, res) {
  const result = await Analysis.deleteMany({ userId: req.user._id });
  await Feedback.deleteMany({ userId: req.user._id });
  res.json({ ok: true, deleted: result.deletedCount });
}

async function deleteAccount(req, res) {
  const password = typeof (req.body || {}).password === 'string' ? req.body.password : '';
  if (!password) {
    return res.status(400).json({ error: 'Please enter your password to confirm.' });
  }
  const ok = await bcrypt.compare(password, req.user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }
  await Analysis.deleteMany({ userId: req.user._id });
  await Feedback.deleteMany({ userId: req.user._id });
  await CommunityReport.updateMany({ reporters: req.user._id }, { $pull: { reporters: req.user._id } });
  await CommunityReport.updateMany({ 'disputes.userId': req.user._id }, { $pull: { disputes: { userId: req.user._id } } });
  await CommunityReport.updateMany({ createdBy: req.user._id }, { $set: { createdBy: null } });
  await AuthToken.deleteMany({ userId: req.user._id });
  await User.deleteOne({ _id: req.user._id });
  clearAuthCookie(res);
  res.json({ ok: true });
}

module.exports = { summary, getPreferences, updatePreferences, exportData, deleteAllReports, deleteAccount };


