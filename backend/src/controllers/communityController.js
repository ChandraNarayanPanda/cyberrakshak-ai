const { T, query, isUniqueViolation } = require('../config/db');
const { isId } = require('../utils/ids');
const { TYPES, hashIndicator, normalize, cleanText } = require('../utils/indicators');
const logger = require('../utils/logger');

const CATEGORIES = ['phishing_link', 'fake_job', 'impersonation', 'scam_message', 'scam_number', 'payment_request'];
const DAY = 24 * 60 * 60 * 1000;
const DAILY_LIMIT = 10;
const MAX_REPORTERS = 500;
const MAX_DISPUTES = 10;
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
  const uid = req.user.id;

  try {
    const { rows: [{ n: recent }] } = await query(
      `SELECT count(*) AS n FROM ${T.reports} WHERE created_by = $1 AND created_at >= $2`,
      [uid, new Date(Date.now() - DAY)]
    );
    if (recent >= DAILY_LIMIT) {
      return res.status(429).json({ error: 'You have reached the daily limit for new reports. Please try again tomorrow.' });
    }

    const hash = hashIndicator(b.type, norm.value);
    const { rows: [existing] } = await query(`SELECT id, reporters FROM ${T.reports} WHERE indicator_hash = $1`, [hash]);
    if (existing) {
      if (existing.reporters.includes(uid)) {
        return res.status(409).json({ error: 'You have already reported this.' });
      }
      // One atomic step, so two people reporting at the same moment are both counted.
      await query(
        `UPDATE ${T.reports}
            SET reporters = array_append(reporters, $2::uuid), report_count = report_count + 1
          WHERE id = $1 AND status IN ('pending', 'approved')
            AND cardinality(reporters) < $3 AND NOT ($2::uuid = ANY (reporters))`,
        [existing.id, uid, MAX_REPORTERS]
      );
      return res.json({ ok: true, message: THANKS });
    }

    await query(
      `INSERT INTO ${T.reports} (category, indicator_type, indicator_value, indicator_hash, display, description, reporters, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, ARRAY[$7::uuid], $7)`,
      [
        b.category,
        b.type,
        // Only links are stored in readable form. Phones, UPI IDs and emails are kept as a keyed hash.
        b.type === 'url' ? norm.value : null,
        hash,
        norm.display,
        description,
        uid,
      ]
    );
    return res.status(201).json({ ok: true, message: THANKS });
  } catch (err) {
    if (isUniqueViolation(err)) return res.json({ ok: true, message: THANKS });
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
    const { rows } = await query(
      `SELECT report_count FROM ${T.reports} WHERE indicator_hash = ANY ($1::text[]) AND status = 'approved'`,
      [hashes]
    );
    return res.json({
      matched: rows.length > 0,
      reportCount: rows.reduce((sum, d) => sum + d.report_count, 0),
    });
  } catch (err) {
    logger.error('community_lookup_error', { message: err.message });
    return res.status(500).json({ error: 'Could not look that up right now. No result was produced, so please do not assume it is safe.' });
  }
}

async function listPublic(req, res) {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 0, 0), 50);
  const { rows } = await query(
    `SELECT id, category, display, report_count, reviewed_at, created_at FROM ${T.reports}
      WHERE status = 'approved' AND indicator_type = 'url'
      ORDER BY reviewed_at DESC NULLS LAST, id
      OFFSET $1 LIMIT 21`,
    [page * 20]
  );
  res.json({
    items: rows.slice(0, 20).map((d) => ({
      id: d.id,
      category: d.category,
      display: d.display,
      reportCount: d.report_count,
      reviewedAt: d.reviewed_at || d.created_at,
    })),
    hasMore: rows.length > 20,
  });
}

async function listMine(req, res) {
  const { rows } = await query(
    `SELECT * FROM ${T.reports} WHERE $1::uuid = ANY (reporters) ORDER BY created_at DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({
    items: rows.map((d) => ({
      id: d.id,
      category: d.category,
      indicatorType: d.indicator_type,
      display: d.display,
      status: d.status,
      note: d.status === 'rejected' || d.status === 'removed' ? d.moderation_note : '',
      createdAt: d.created_at,
    })),
  });
}

async function dispute(req, res) {
  const { id } = req.params;
  if (!isId(id)) return res.status(400).json({ error: 'Invalid report.' });
  const reason = cleanText((req.body || {}).reason, 300);
  if (reason.length < 5) {
    return res.status(400).json({ error: 'Please explain briefly why this should be corrected or removed (at least 5 characters).' });
  }
  const uid = req.user.id;
  const { rows: [doc] } = await query(`SELECT status, disputes FROM ${T.reports} WHERE id = $1`, [id]);
  if (!doc || doc.status !== 'approved') {
    return res.status(404).json({ error: 'That report is not listed.' });
  }
  if (doc.disputes.some((d) => d.userId === uid)) {
    return res.status(409).json({ error: 'You have already sent a request about this report.' });
  }
  if (doc.disputes.length >= MAX_DISPUTES) {
    return res.json({ ok: true, message: 'A moderator is already reviewing this report. Thank you.' });
  }
  // Added in one atomic step, with the same rules checked again inside it.
  await query(
    `UPDATE ${T.reports} SET disputes = disputes || $2::jsonb
      WHERE id = $1 AND status = 'approved' AND jsonb_array_length(disputes) < $4
        AND NOT disputes @> $3::jsonb`,
    [
      id,
      JSON.stringify([{ userId: uid, reason, createdAt: new Date().toISOString() }]),
      JSON.stringify([{ userId: uid }]),
      MAX_DISPUTES,
    ]
  );
  return res.json({ ok: true, message: 'Thank you. A moderator will review your request.' });
}

module.exports = { createReport, lookup, listPublic, listMine, dispute, CATEGORIES };
