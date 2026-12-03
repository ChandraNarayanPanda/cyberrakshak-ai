const mongoose = require('mongoose');
const Analysis = require('../models/Analysis');
const Feedback = require('../models/Feedback');
const logger = require('../utils/logger');

const RATINGS = ['helpful', 'too_cautious', 'missed_something', 'unclear'];

async function createFeedback(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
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
    const analysis = await Analysis.findById(id).lean();
    if (!analysis) {
      return res.status(404).json({ error: 'This result is no longer available (results are deleted after the retention period).' });
    }
    if (analysis.userId && !(req.user && String(req.user._id) === String(analysis.userId))) {
      return res.status(403).json({ error: 'You can only send feedback on your own results.' });
    }

    await Feedback.findOneAndUpdate(
      { analysisId: analysis._id },
      {
        $set: {
          userId: req.user ? req.user._id : null,
          rating: body.rating,
          note,
          inputType: analysis.inputType,
          riskLabel: analysis.riskLabel,
          engineVersion: analysis.engineVersion,
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, new: true }
    );
    return res.json({ ok: true });
  } catch (err) {
    logger.error('feedback_error', { message: err.message });
    return res.status(500).json({ error: 'Could not save your feedback. Please try again.' });
  }
}

module.exports = { createFeedback };
