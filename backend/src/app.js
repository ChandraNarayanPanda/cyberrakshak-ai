const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const analysisRoutes = require('./routes/analysisRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const { csrfOriginCheck, allowedOrigins } = require('./middleware/csrf');
const communityRoutes = require('./routes/communityRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { requestId, accessLog } = require('./middleware/requestContext');
const { errorHandler } = require('./middleware/errorHandler');
const { aiHealth } = require('./services/aiClient');
const { trustProxySetting } = require('./config/env');

const app = express();

app.disable('x-powered-by');
// Number of proxies in front of us (hosting platform, Vercel rewrite). Needed for
// correct client IPs in rate limits and for knowing the request was HTTPS.
app.set('trust proxy', trustProxySetting(process.env) || false);
app.use(requestId);
app.use(accessLog);
app.use(helmet());
app.use(cors({
  // The same exact list the CSRF check uses.
  origin: allowedOrigins(),
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(csrfOriginCheck);

// Always answers 200 while the backend runs, so hosting health checks pass.
// "analysis" tells the website whether checks can run right now.
app.get('/api/health', async (req, res) => {
  res.json({
    status: 'ok',
    service: 'cyberrakshak-backend',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    analysis: await aiHealth(),
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/analyses', analysisRoutes);
app.use('/api/me', userRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler);

module.exports = app;


