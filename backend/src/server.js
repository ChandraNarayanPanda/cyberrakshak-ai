require('dotenv').config();

const logger = require('./utils/logger');
const { validateEnv } = require('./config/env');

// Stop at once if the configuration is unsafe. Messages name variables, never values.
const { errors, warnings } = validateEnv(process.env);
for (const message of warnings) logger.warn('config_warning', { message });
if (errors.length) {
  for (const message of errors) logger.error('config_error', { message });
  logger.error('startup_aborted', { message: `${errors.length} configuration problem(s). Fix them in backend/.env or the hosting dashboard.` });
  process.exit(1);
}

const app = require('./app');
const { connectDB, hideSecrets } = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    logger.info('database_connected');
  } catch (err) {
    logger.error('database_connection_failed', { message: hideSecrets(err.message) });
    process.exit(1);
  }
  app.listen(PORT, () => {
    logger.info('server_started', { port: Number(PORT), url: `http://localhost:${PORT}`, mode: process.env.NODE_ENV || 'development' });
  });
}

start();
