const crypto = require('crypto');
const logger = require('../utils/logger');

const ID_RE = /^[A-Za-z0-9-]{8,64}$/;

// Every request gets an ID. It is sent back in the X-Request-Id header and
// written in the log, so a user can quote it when reporting a problem.
function requestId(req, res, next) {
  const incoming = req.get('x-request-id');
  req.id = incoming && ID_RE.test(incoming) ? incoming : crypto.randomUUID();
  res.set('X-Request-Id', req.id);
  next();
}

// One log line per request: method, path WITHOUT the query string, status, time taken.
function accessLog(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info('request', {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      ms: Math.round(ms),
    });
  });
  next();
}

module.exports = { requestId, accessLog };
