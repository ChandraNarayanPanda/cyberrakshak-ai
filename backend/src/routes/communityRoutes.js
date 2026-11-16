const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/communityController');
const { requireAuth, requireVerified } = require('../middleware/auth');

const router = express.Router();

const limit = (windowMs, max, message) =>
  rateLimit({ windowMs, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: message } });

const lookupLimiter = limit(60 * 1000, 30, 'Too many lookups. Please wait a minute.');
const listLimiter = limit(60 * 1000, 60, 'Too many requests. Please wait a minute.');
const writeLimiter = limit(60 * 60 * 1000, 20, 'Too many submissions. Please try again later.');

router.get('/recent', listLimiter, c.listPublic);
router.post('/lookup', lookupLimiter, c.lookup);
router.get('/mine', listLimiter, requireAuth, c.listMine);
router.post('/reports', writeLimiter, requireAuth, requireVerified, c.createReport);
router.post('/reports/:id/dispute', writeLimiter, requireAuth, requireVerified, c.dispute);

module.exports = router;

