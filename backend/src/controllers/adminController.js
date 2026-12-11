const User = require('../models/User');
const { T, query, tx } = require('../config/db');
const { isId } = require('../utils/ids');
const { cleanText } = require('../utils/indicators');

const VIEWS = {
  pending: `WHERE status = 'pending' ORDER BY created_at ASC`,
  disputed: `WHERE status = 'approved' AND jsonb_array_length(disputes) > 0 ORDER BY created_at ASC`,
  reviewed: `WHERE status IN ('approved', 'rejected', 'removed') ORDER BY reviewed_at DESC NULLS LAST`,
};

// What each action may be applied to, and what it does.
const ACTIONS = {
  approve: { from: ['pending'], to: 'approved' },
  reject: { from: ['pending'], to: 'rejected' },
  remove: { from: ['pending', 'approved'], to: 'removed' },
  dismiss_disputes: { from: ['approved'], to: null },
};

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r.k, r.n]));

function toItem(d) {
  return {
    id: d.id,
    category: d.category,
    indicatorType: d.indicator_type,
    display: d.display,
    description: d.description,
    reportCount: d.report_count,
    status: d.status,
    createdAt: d.created_at,
    reviewedAt: d.reviewed_at || null,
    moderationNote: d.moderation_note || '',
    // Reasons only. Who sent a request is not shown.
    disputes: (d.disputes || []).map((x) => ({ reason: x.reason, createdAt: x.createdAt })),
  };
}

async function stats(req, res) {
  const [users, analyses, reportsByStatus, disputed, feedbackByRating, mistakes] = await Promise.all([
    User.count(),
    query(`SELECT count(*) AS n FROM ${T.analyses} WHERE expires_at > now()`).then((r) => r.rows[0].n),
    query(`SELECT status AS k, count(*) AS n FROM ${T.reports} GROUP BY status`).then((r) => r.rows),
    query(`SELECT count(*) AS n FROM ${T.reports} WHERE status = 'approved' AND jsonb_array_length(disputes) > 0`).then((r) => r.rows[0].n),
    query(`SELECT rating AS k, count(*) AS n FROM ${T.feedback} WHERE expires_at > now() GROUP BY rating`).then((r) => r.rows),
    query(
      `SELECT input_type, rating, count(*) AS n FROM ${T.feedback}
        WHERE expires_at > now() AND rating IN ('too_cautious', 'missed_something')
        GROUP BY input_type, rating`
    ).then((r) => r.rows),
  ]);
  res.json({
    users,
    analyses,
    reports: toMap(reportsByStatus),
    disputed,
    feedback: toMap(feedbackByRating),
    feedbackMistakes: mistakes.map((r) => ({ inputType: r.input_type || 'unknown', rating: r.rating, count: r.n })),
  });
}

async function queue(req, res) {
  const view = Object.prototype.hasOwnProperty.call(VIEWS, req.query.view) ? req.query.view : 'pending';
  const { rows } = await query(`SELECT * FROM ${T.reports} ${VIEWS[view]} LIMIT 50`);
  res.json({ items: rows.map(toItem) });
}

async function moderate(req, res) {
  const { id } = req.params;
  if (!isId(id)) return res.status(400).json({ error: 'Invalid report.' });

  const body = req.body || {};
  const rule = typeof body.action === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, body.action) ? ACTIONS[body.action] : null;
  if (!rule) return res.status(400).json({ error: 'Unknown action.' });
  const note = cleanText(body.note, 200);

  // Read, check and change the report in one transaction, with the row locked, so two
  // moderators cannot act on the same report at the same time.
  const outcome = await tx(async (c) => {
    const { rows: [doc] } = await c.query(`SELECT status, disputes FROM ${T.reports} WHERE id = $1 FOR UPDATE`, [id]);
    if (!doc) return { code: 404, body: { error: 'Report not found.' } };
    if (!rule.from.includes(doc.status)) {
      return { code: 409, body: { error: `You cannot do that to a report that is ${doc.status}.` } };
    }
    if (body.action === 'dismiss_disputes' && !doc.disputes.length) {
      return { code: 409, body: { error: 'There are no requests to dismiss.' } };
    }
    const status = rule.to || doc.status;
    await c.query(
      `UPDATE ${T.reports}
          SET status = $2, disputes = CASE WHEN $3 THEN '[]'::jsonb ELSE disputes END,
              moderation_note = $4, reviewed_by = $5, reviewed_at = now()
        WHERE id = $1`,
      [id, status, body.action === 'dismiss_disputes', note, req.user.id]
    );
    await c.query(
      `INSERT INTO ${T.audit} (admin_id, action, target_type, target_id, note) VALUES ($1, $2, 'community_report', $3, $4)`,
      [req.user.id, body.action, id, note]
    );
    return { code: 200, body: { ok: true, status } };
  });
  return res.status(outcome.code).json(outcome.body);
}

async function audit(req, res) {
  const { rows } = await query(
    `SELECT a.id, a.action, a.target_type, a.note, a.created_at, u.display_name
       FROM ${T.audit} a LEFT JOIN ${T.users} u ON u.id = a.admin_id
      ORDER BY a.created_at DESC LIMIT 50`
  );
  res.json({
    items: rows.map((r) => ({
      id: r.id,
      admin: r.display_name || 'system',
      action: r.action,
      targetType: r.target_type,
      note: r.note || '',
      createdAt: r.created_at,
    })),
  });
}

module.exports = { stats, queue, moderate, audit };
