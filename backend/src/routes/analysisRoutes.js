const express = require('express');
const rateLimit = require('express-rate-limit');
const { createTextAnalysis, createUrlAnalysis } = require('../controllers/analysisController');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute and try again.' },
});

router.post('/', limiter, createTextAnalysis);
router.post('/url', limiter, createUrlAnalysis);

module.exports = router;
