const Analysis = require('../models/Analysis');
const { analyzeText, analyzeUrl } = require('../services/aiClient');

const UNAVAILABLE =
  'The analysis service is unavailable right now. No result was produced, so please do not assume it is safe.';

async function run(res, inputType, callAi) {
  let result;
  try {
    result = await callAi();
  } catch (err) {
    console.error('AI service error:', err.message);
    return res.status(503).json({ error: UNAVAILABLE });
  }

  let id = null;
  try {
    const saved = await Analysis.create({
      inputType,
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

async function createTextAnalysis(req, res) {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    return res.status(400).json({ error: 'Please provide the text to analyze.' });
  }
  if (text.length > 5000) {
    return res.status(400).json({ error: 'Text is too long (maximum 5000 characters).' });
  }
  return run(res, 'text', () => analyzeText(text));
}

async function createUrlAnalysis(req, res) {
  const url = typeof req.body.url === 'string' ? req.body.url.trim() : '';
  if (url.length < 4) {
    return res.status(400).json({ error: 'Please provide the link to analyze.' });
  }
  if (url.length > 2048) {
    return res.status(400).json({ error: 'Link is too long (maximum 2048 characters).' });
  }
  return run(res, 'url', () => analyzeUrl(url));
}

module.exports = { createTextAnalysis, createUrlAnalysis };
