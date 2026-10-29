const Analysis = require('../models/Analysis');
const { analyzeText } = require('../services/aiClient');

async function createTextAnalysis(req, res) {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';

  if (!text) {
    return res.status(400).json({ error: 'Please provide the text to analyze.' });
  }
  if (text.length > 5000) {
    return res.status(400).json({ error: 'Text is too long (maximum 5000 characters).' });
  }

  let result;
  try {
    result = await analyzeText(text);
  } catch (err) {
    console.error('AI service error:', err.message);
    return res.status(503).json({
      error: 'The analysis service is unavailable right now. No result was produced, so please do not assume the message is safe.',
    });
  }

  let id = null;
  try {
    const saved = await Analysis.create({
      inputType: 'text',
      riskLabel: result.risk_label,
      categories: result.categories,
      findings: result.findings.map((f) => ({
        ruleId: f.rule_id,
        title: f.title,
        category: f.category,
        severity: f.severity,
        evidence: f.evidence,
      })),
      engineVersion: result.engine_version,
      mlModel: result.ml_model,
    });
    id = saved._id;
  } catch (err) {
    console.error('Could not save analysis:', err.message);
  }

  return res.json({ id, saved: id !== null, ...result });
}

module.exports = { createTextAnalysis };
