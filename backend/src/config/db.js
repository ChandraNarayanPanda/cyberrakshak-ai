const mongoose = require('mongoose');
const logger = require('../utils/logger');

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    logger.error('config_error', { message: 'MONGODB_URI is missing in backend/.env' });
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    logger.info('mongodb_connected');
  } catch (err) {
    logger.error('mongodb_connection_failed', { message: err.message });
    process.exit(1);
  }
}

module.exports = connectDB;