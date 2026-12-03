const logger = require('../utils/logger');

// Last line of defence. The user never sees stack traces or internal messages.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request was not valid JSON.', requestId: req.id });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request is too large.', requestId: req.id });
  }

  logger.error('unhandled_error', {
    requestId: req.id,
    method: req.method,
    path: req.originalUrl.split('?')[0],
    name: err && err.name,
    message: err && err.message,
  });
  return res.status(500).json({
    error: 'Something went wrong on our side. Please try again later.',
    requestId: req.id,
  });
}

module.exports = { errorHandler };
