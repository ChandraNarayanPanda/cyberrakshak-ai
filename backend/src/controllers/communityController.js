const mongoose = require('mongoose');
const CommunityReport = require('../models/CommunityReport');
const { TYPES, hashIndicator, normalize, cleanText } = require('../utils/indicators');
const logger = require('../utils/logger');

const CATEGORIES = ['phishing_link', 'fake_job', 'impersonation', 'scam_message', 'scam_number', 'payment_request'];
const DAY = 24 * 60 * 60 * 1000;
const DAILY_LIMIT = 10;
const THANKS = 'Thank you. A moderator will review your report. Nothing is made public until it is approved.';

async function createReport(req, res) {
  const b = req.body || {};
  if (b.consent !== true) {
    return res.status(400).json({ error: 'Please tick the box to confirm you understand how reports are used.' });
  }
  if (typeof b.category !== 'string' || !CATEGORIES.includes(b.category)) {
    return res.status(400).json({ error: 'Please choose a category.' });
  }
  if (typeof b.type !== 'string' || !TYPES.includes(b.type)) {
    return res.status(400).json({ error: 'Please choose what you are reporting.' });
  }
  const norm = normalize(b.type, b.value);
  if (!norm) {
    return res.status(400).json({ error: 'That does not look like a valid link, phone number, UPI ID or email address.' });
  }
  const description = cleanText(b.description, 500);

  try {
    const recent = await CommunityReport.countDocuments({ createdBy: req.user._id, createdAt: { $gte: new Date(Date.now() - DAY) } });
    if (recent >= DAILY_LIMIT) {
      return res.status(429).json({ error: 'You have reached the daily limit for new reports. Please try again tomorrow.' });
    }

    const hash = hashIndicator(b.type, norm.value);
    const existing = await CommunityReport.findOne({ indicatorHash: hash });
    if (existing) {
      if (existing.reporters.some((id) => String(id) === String(req.user._id))) {
        return res.status(409).json({ error: 'You have already reported this.' });
      }
      if (['pending', 'approved'].includes(existing.status) && existing.reporters.length < 500) {
        existing.reporters.push(req.user._id);
        existing.reportCount += 1;
        await existing.save();
      }
      return res.json({ ok: true, message: THANKS });
    }

    await CommunityReport.create({
      category: b.category,
      indicatorType: b.type,
      // Only links are stored in readable form. Phones, UPI IDs and emails are kept as a keyed hash.
      indicatorValue: b.type === 'url' ? norm.value : undefined,
      indicatorHash: hash,
      display: norm.display,
      description,
      reporters: [req.user._id],
      createdBy: req.user._id,
    });
    return res.status(201).json({ ok: true, message: THANKS });
  } catch (err) {
    if (err && err.code === 11000) return res.json({ ok: true, message: THANKS });
    logger.error('community_report_error', { message: err.message });
    return res.status(500).json({ error: 'Could not save your report. Please try again.' });
  }
}

async function lookup(req, res) {
  const b = req.body || {};
  const type = typeof b.type === 'string' ? b.type : '';
  const norm = TYPES.includes(type) ? normalize(type, b.value) : null;
  if (!norm) {
    return res.status(400).json({ error: 'That does not look like a valid link, phone number, UPI ID or email address.' });
  }
  const hashes = [hashIndicator(type, norm.value)];
  if (type === 'url') {
    const host = norm.value.split('/')[0];
    if (host !== norm.value) hashes.push(hashIndicator('url', host));
  }
  try {
    const docs = await CommunityReport.find({ indicatorHash: { $in: hashes }, status: 'approved' }).lean();
    return res.json({
      matched: docs.length > 0,
      reportCount: docs.reduce((sum, d) => sum + d.reportCount, 0),
    });
  } catch (err) {
    logger.error('community_lookup_error', { message: err.message });
    return res.status(500).json({ error: 'Could not look that up right now. No result was produced, so please do not assume it is safe.' });
  }
}

async function listPublic(req, res) {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 0, 0), 50);
  const items = await CommunityReport.find({ status: 'approved', indicatorType: 'url' })
    .sort({ reviewedAt: -1 })
    .skip(page * 20)
    .limit(21)
    .lean();
  res.json({
    items: items.slice(0, 20).map((d) => ({
      id: d._id,
      category: d.category,
      display: d.display,
      reportCount: d.reportCount,
      reviewedAt: d.reviewedAt || d.createdAt,
    })),
    hasMore: items.length > 20,
  });
}

async function listMine(req, res) {
  const items = await CommunityReport.find({ reporters: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({
    items: items.map((d) => ({
      id: d._id,
      category: d.category,
      indicatorType: d.indicatorType,
      display: d.display,
      status: d.status,
      note: d.status === 'rejected' || d.status === 'removed' ? d.moderationNote : '',
      createdAt: d.createdAt,
    })),
  });
}

async function dispute(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Invalid report.' });
  const reason = cleanText((req.body || {}).reason, 300);
  if (reason.length < 5) {
    return res.status(400).json({ error: 'Please explain briefly why this should be corrected or removed (at least 5 characters).' });
  }
  const doc = await CommunityReport.findById(id);
  if (!doc || doc.status !== 'approved') {
    return res.status(404).json({ error: 'That report is not listed.' });
  }
  if (doc.disputes.some((d) => String(d.userId) === String(req.user._id))) {
    return res.status(409).json({ error: 'You have already sent a request about this report.' });
  }
  if (doc.disputes.length >= 10) {
    return res.json({ ok: true, message: 'A moderator is already reviewing this report. Thank you.' });
  }
  doc.disputes.push({ userId: req.user._id, reason, createdAt: new Date() });
  await doc.save();
  return res.json({ ok: true, message: 'Thank you. A moderator will review your request.' });
}

module.exports = { createReport, lookup, listPublic, listMine, dispute, CATEGORIES };
