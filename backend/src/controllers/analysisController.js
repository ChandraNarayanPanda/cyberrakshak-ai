const mongoose = require('mongoose');
const Analysis = require('../models/Analysis');
const Feedback = require('../models/Feedback');
const { analyzeText, analyzeUrl, analyzeJob, analyzeQr, analyzeScreenshot } = require('../services/aiClient');
const logger = require('../utils/logger');

const UNAVAILABLE =
  'The analysis service is unavailable right now. No result was produced, so please do not assume it is safe.';
const DAY = 24 * 60 * 60 * 1000;

async function run(req, res, inputType, callAi) {
  let result;
  try {
    result = await callAi();
  } catch (err) {
    logger.error('ai_service_error', { requestId: req.id, status: err.status, message: err.message });
    // 401/403 mean the shared key is wrong: a server problem, not the user's content.
    if (err.status >= 400 && err.status < 500 && err.status !== 401 && err.status !== 403) return res.status(400).json({ error: err.detail || 'The submitted content could not be analyzed.' });
    return res.status(503).json({ error: UNAVAILABLE });
  }

  // Logged-in users can turn saving off in the Privacy Center.
  const prefs = (req.user && req.user.preferences) || {};
  const saveReports = prefs.saveReports !== false;
  const retentionDays = prefs.retentionDays || 30;

  let id = null;
  if (!req.user || saveReports) {
    try {
      const saved = await Analysis.create({
        userId: req.user ? req.user._id : null,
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
        expiresAt: new Date(Date.now() + (req.user ? retentionDays : 30) * DAY),
      });
      id = saved._id;
    } catch (err) {
      logger.error('could_not_save_analysis', { message: err.message });
    }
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
  return run(req, res, 'text', () => analyzeText(text));
}

async function createUrlAnalysis(req, res) {
  const url = typeof req.body.url === 'string' ? req.body.url.trim() : '';
  if (url.length < 4) {
    return res.status(400).json({ error: 'Please provide the link to analyze.' });
  }
  if (url.length > 2048) {
    return res.status(400).json({ error: 'Link is too long (maximum 2048 characters).' });
  }
  return run(req, res, 'url', () => analyzeUrl(url, req.body.check_reputation === true));
}

async function createJobAnalysis(req, res) {
  const b = req.body || {};
  const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  const description = clean(b.description, 5000);
  if (description.length < 15) {
    return res.status(400).json({ error: 'Please paste the job offer or the recruiter message (at least a sentence or two).' });
  }

  const payload = { description };
  const company = clean(b.company_name, 120);
  const title = clean(b.job_title, 120);
  const email = clean(b.recruiter_email, 254);
  const url = clean(b.job_url, 2048);
  if (company) payload.company_name = company;
  if (title) payload.job_title = title;
  if (email) payload.recruiter_email = email;
  if (url) payload.job_url = url;

  return run(req, res, 'job', () => analyzeJob(payload));
}

async function listMine(req, res) {
  const items = await Analysis.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({
    reports: items.map((a) => ({
      id: a._id,
      inputType: a.inputType,
      riskLabel: a.riskLabel,
      categories: a.categories,
      findings: (a.findings || []).map((f) => ({ title: f.title, severity: f.severity })),
      createdAt: a.createdAt,
      expiresAt: a.expiresAt,
    })),
  });
}

async function deleteMine(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid report id.' });
  }
  const removed = await Analysis.findOneAndDelete({ _id: id, userId: req.user._id });
  if (!removed) {
    return res.status(404).json({ error: 'Report not found.' });
  }
  await Feedback.deleteOne({ analysisId: id });
  return res.json({ ok: true });
}

module.exports = { createTextAnalysis, createUrlAnalysis, createJobAnalysis, listMine, deleteMine };


async function createQrAnalysis(req, res) {
  const contextReceive = !!req.body && req.body.context_receive === 'true';
  return run(req, res, 'qr', () => analyzeQr(req.file.buffer, req.file.detectedType, contextReceive));
}

module.exports.createQrAnalysis = createQrAnalysis;


async function createScreenshotAnalysis(req, res) {
  return run(req, res, 'screenshot', () => analyzeScreenshot(req.file.buffer, req.file.detectedType));
}

module.exports.createScreenshotAnalysis = createScreenshotAnalysis;


