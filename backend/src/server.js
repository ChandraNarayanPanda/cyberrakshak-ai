require('dotenv').config();

const logger = require('./utils/logger');

const isProd = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  logger.error('config_error', { message: 'JWT_SECRET is missing or shorter than 32 characters in backend/.env' });
  process.exit(1);
}

const aiKey = (process.env.AI_INTERNAL_KEY || '').trim();
if (aiKey.length < 32) {
  if (isProd) {
    logger.error('config_error', { message: 'AI_INTERNAL_KEY is missing or shorter than 32 characters. It must match ai-service/.env.' });
    process.exit(1);
  }
  logger.warn('config_warning', { message: 'AI_INTERNAL_KEY is not set (development). Set the same value in backend/.env and ai-service/.env.' });
}

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    logger.info('server_started', { port: Number(PORT), url: `http://localhost:${PORT}` });
  });
}

start();
