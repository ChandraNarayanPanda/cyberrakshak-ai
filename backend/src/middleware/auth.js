const jwt = require('jsonwebtoken');
const User = require('../models/User');

const COOKIE = 'cr_token';
const isProd = process.env.NODE_ENV === 'production';

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET is missing or too short');
  return s;
}

function cookieOptions() {
  return { httpOnly: true, sameSite: 'lax', secure: isProd };
}

function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, secret(), { expiresIn: '7d' });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

async function loadUser(req) {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret());
    const user = await User.findById(payload.sub);
    return user && user.status === 'active' ? user : null;
  } catch {
    return null;
  }
}

async function optionalAuth(req, res, next) {
  req.user = await loadUser(req);
  next();
}

async function requireAuth(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in to continue.' });
  req.user = user;
  next();
}

module.exports = { setAuthCookie, clearAuthCookie, optionalAuth, requireAuth };
