const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});

router.get('/summary', requireAuth, c.summary);
router.get('/preferences', requireAuth, c.getPreferences);
router.patch('/preferences', requireAuth, c.updatePreferences);
router.get('/export', requireAuth, c.exportData);
router.delete('/reports', requireAuth, c.deleteAllReports);
router.delete('/', limiter, requireAuth, c.deleteAccount);

module.exports = router;
