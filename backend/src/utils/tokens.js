const crypto = require('crypto');

// The link holds the random token. The database holds only its hash.
function newToken() {
  const raw = crypto.randomBytes(32).toString('base64url');
  return { raw, hash: hashToken(raw) };
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

module.exports = { newToken, hashToken };
