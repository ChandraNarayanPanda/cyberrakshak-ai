const { T, query } = require('../config/db');
const { isId } = require('../utils/ids');
const logger = require('../utils/logger');

const RATINGS = ['helpful', 'too_cautious', 'missed_something', 'unclear'];

async function createFeedback(req, res) {
  const { id } = req.params;
  if (!isId(id)) {
    return res.status(400).json({ error: 'Invalid result id.' });
  }

  const body = req.body || {};
  if (typeof body.rating !== 'string' || !RATINGS.includes(body.rating)) {
    return res.status(400).json({ error: 'Please choose one of the feedback options.' });
  }
  if (body.note !== undefined && typeof body.note !== 'string') {
    return res.status(400).json({ error: 'The note must be text.' });
  }
  // Mask long digit strings (phone, card or Aadhaar numbers) in case someone types them.
  const note = (body.note || '').trim().slice(0, 500).replace(/\d{6,}/g, '******');

  try {
    const { rows } = await query(`SELECT * FROM ${T.analyses} WHERE id = $1 AND expires_at > now()`, [id]);
    const analysis = rows[0];
    if (!analysis) {
      return res.status(404).json({ error: 'This result is no longer available (results are deleted after the retention period).' });
    }
    if (analysis.user_id && !(req.user && req.user.id === analysis.user_id)) {
      return res.status(403).json({ error: 'You can only send feedback on your own results.' });
    }

    // One feedback per result: a second answer replaces the first (created_at is kept).
    await query(
      `INSERT INTO ${T.feedback} (analysis_id, user_id, rating, note, input_type, risk_label, engine_version)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (analysis_id) DO UPDATE SET
         user_id = EXCLUDED.user_id, rating = EXCLUDED.rating, note = EXCLUDED.note,
         input_type = EXCLUDED.input_type, risk_label = EXCLUDED.risk_label, engine_version = EXCLUDED.engine_version`,
      [analysis.id, req.user ? req.user.id : null, body.rating, note, analysis.input_type, analysis.risk_label, analysis.engine_version]
    );
    return res.json({ ok: true });
  } catch (err) {
    logger.error('feedback_error', { message: err.message });
    return res.status(500).json({ error: 'Could not save your feedback. Please try again.' });
  }
}

module.exports = { createFeedback };
