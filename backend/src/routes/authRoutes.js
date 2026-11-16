const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { optionalAuth, requireAuth } = require('../middleware/auth');

const router = express.Router();

const limit = (windowMs, max, message) =>
  rateLimit({ windowMs, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: message } });

const authLimiter = limit(15 * 60 * 1000, 30, 'Too many attempts. Please wait a few minutes and try again.');
const mailLimiter = limit(60 * 60 * 1000, 5, 'Too many email requests. Please try again in an hour.');

router.post('/register', authLimiter, c.register);
router.post('/login', authLimiter, c.login);
router.post('/logout', c.logout);
router.get('/me', optionalAuth, c.me);

router.post('/verify-email', authLimiter, c.verifyEmail);
router.post('/resend-verification', mailLimiter, requireAuth, c.resendVerification);
router.post('/forgot-password', mailLimiter, c.forgotPassword);
router.post('/reset-password', authLimiter, c.resetPassword);
router.post('/change-password', authLimiter, requireAuth, c.changePassword);
router.post('/logout-all', requireAuth, c.logoutAll);

module.exports = router;
