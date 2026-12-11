const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { T, query, tx } = require('../config/db');
const { listItem } = require('./analysisController');
const { clearAuthCookie } = require('../middleware/auth');

const DAY = 24 * 60 * 60 * 1000;
const RETENTION = [7, 30, 90];

function prefsOf(user) {
  const p = user.preferences || {};
  return { retentionDays: p.retentionDays || 30, saveReports: p.saveReports !== false };
}

// Only results that have not expired yet.
const MINE = `user_id = $1 AND expires_at > now()`;

async function summary(req, res) {
  const uid = req.user.id;
  const fmt = { timeZone: 'Asia/Kolkata' };
  const days = [];
  for (let i = 13; i >= 0; i--) {
    days.push(new Date(Date.now() - i * DAY).toLocaleDateString('en-CA', fmt));
  }

  const one = (sql, params) => query(sql, params).then((r) => r.rows[0].n);
  const all = (sql, params) => query(sql, params).then((r) => r.rows);

  const [total, last7Days, byRisk, byType, byCategory, daily, recent] = await Promise.all([
    one(`SELECT count(*) AS n FROM ${T.analyses} WHERE ${MINE}`, [uid]),
    one(`SELECT count(*) AS n FROM ${T.analyses} WHERE ${MINE} AND created_at >= $2`, [uid, new Date(Date.now() - 7 * DAY)]),
    all(`SELECT risk_label AS k, count(*) AS n FROM ${T.analyses} WHERE ${MINE} GROUP BY risk_label`, [uid]),
    all(`SELECT input_type AS k, count(*) AS n FROM ${T.analyses} WHERE ${MINE} GROUP BY input_type`, [uid]),
    all(
      `SELECT c AS k, count(*) AS n FROM ${T.analyses}, unnest(categories) AS c
        WHERE ${MINE} GROUP BY c ORDER BY n DESC, c LIMIT 6`,
      [uid]
    ),
    all(
      `SELECT to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS k, count(*) AS n
         FROM ${T.analyses} WHERE ${MINE} AND created_at >= $2 GROUP BY k`,
      [uid, new Date(Date.now() - 15 * DAY)]
    ),
    all(`SELECT * FROM ${T.analyses} WHERE ${MINE} ORDER BY created_at DESC LIMIT 5`, [uid]),
  ]);

  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r.k, r.n]));
  const dailyMap = toMap(daily);

  res.json({
    total,
    last7Days,
    byRisk: toMap(byRisk),
    byType: toMap(byType),
    byCategory: byCategory.map((r) => ({ name: r.k, count: r.n })),
    daily: days.map((d) => ({ date: d, count: dailyMap[d] || 0 })),
    recent: recent.map(listItem),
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
    update.retentionDays = n;
  }
  if (b.saveReports !== undefined) {
    if (typeof b.saveReports !== 'boolean') {
      return res.status(400).json({ error: 'Invalid value for saving reports.' });
    }
    update.saveReports = b.saveReports;
  }
  if (Object.keys(update).length === 0) {
    return res.status(400).json({ error: 'Nothing to update.' });
  }

  const user = await User.update(req.user.id, update);
  res.json({ preferences: prefsOf(user) });
}

async function exportData(req, res) {
  const uid = req.user.id;
  const { rows: reports } = await query(`SELECT * FROM ${T.analyses} WHERE ${MINE} ORDER BY created_at DESC`, [uid]);
  const { rows: feedback } = await query(
    `SELECT * FROM ${T.feedback} WHERE user_id = $1 AND expires_at > now() ORDER BY created_at DESC`,
    [uid]
  );
  const { rows: communityReports } = await query(
    `SELECT * FROM ${T.reports} WHERE $1::uuid = ANY (reporters) ORDER BY created_at DESC`,
    [uid]
  );
  res.json({
    exportedAt: new Date().toISOString(),
    account: {
      displayName: req.user.displayName,
      email: req.user.email,
      createdAt: req.user.createdAt,
      preferences: prefsOf(req.user),
    },
    feedback: feedback.map((f) => ({ id: f.id, analysisId: f.analysis_id, rating: f.rating, note: f.note, createdAt: f.created_at })),
    communityReports: communityReports.map((r) => ({ id: r.id, category: r.category, type: r.indicator_type, display: r.display, status: r.status, createdAt: r.created_at })),
    reports: reports.map((a) => ({
      id: a.id,
      inputType: a.input_type,
      riskLabel: a.risk_label,
      categories: a.categories,
      findings: a.findings,
      engineVersion: a.engine_version,
      createdAt: a.created_at,
      expiresAt: a.expires_at,
    })),
  });
}

async function deleteAllReports(req, res) {
  const result = await query(`DELETE FROM ${T.analyses} WHERE user_id = $1`, [req.user.id]);
  await query(`DELETE FROM ${T.feedback} WHERE user_id = $1`, [req.user.id]);
  res.json({ ok: true, deleted: result.rowCount });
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
  const uid = req.user.id;
  // All or nothing. Deleting the user row also deletes their results, feedback and email
  // links (ON DELETE CASCADE) and clears created_by / reviewed_by / admin_id (ON DELETE SET NULL).
  // Their ID is removed from the community reports' reporter and dispute lists by hand.
  await tx(async (c) => {
    await c.query(`UPDATE ${T.reports} SET reporters = array_remove(reporters, $1::uuid) WHERE $1::uuid = ANY (reporters)`, [uid]);
    await c.query(
      `UPDATE ${T.reports}
          SET disputes = COALESCE((SELECT jsonb_agg(d) FROM jsonb_array_elements(disputes) AS d WHERE d->>'userId' <> $1), '[]'::jsonb)
        WHERE disputes @> $2::jsonb`,
      [uid, JSON.stringify([{ userId: uid }])]
    );
    await c.query(`DELETE FROM ${T.users} WHERE id = $1`, [uid]);
  });
  clearAuthCookie(res);
  res.json({ ok: true });
}

module.exports = { summary, getPreferences, updatePreferences, exportData, deleteAllReports, deleteAccount };
