const express = require('express');
const rateLimit = require('express-rate-limit');
const { createTextAnalysis, createUrlAnalysis, createJobAnalysis, createQrAnalysis, createScreenshotAnalysis, listMine, deleteMine } = require('../controllers/analysisController');
const { optionalAuth, requireAuth } = require('../middleware/auth');
const { handleUpload } = require('../middleware/upload');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute and try again.' },
});

router.post('/', limiter, optionalAuth, createTextAnalysis);
router.post('/url', limiter, optionalAuth, createUrlAnalysis);
router.post('/job', limiter, optionalAuth, createJobAnalysis);
router.post('/qr', limiter, optionalAuth, handleUpload, createQrAnalysis);
router.get('/mine', requireAuth, listMine);
router.delete('/:id', requireAuth, deleteMine);

const heavyLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute and try again.' },
});

router.post('/screenshot', heavyLimiter, optionalAuth, handleUpload, createScreenshotAnalysis);

const { createFeedback } = require('../controllers/feedbackController');

const feedbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute and try again.' },
});

router.post('/:id/feedback', feedbackLimiter, optionalAuth, createFeedback);

module.exports = router;




