const express = require('express');
const rateLimit = require('express-rate-limit');
const a = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute.' },
});

// Every admin route needs a logged-in user whose role in the database is admin.
router.use(adminLimiter, requireAuth, requireAdmin);

router.get('/stats', a.stats);
router.get('/queue', a.queue);
router.post('/reports/:id/moderate', a.moderate);
router.get('/audit', a.audit);

module.exports = router;
