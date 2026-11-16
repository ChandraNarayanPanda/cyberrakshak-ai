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

// The token carries the user's "session version". Raising it in the database signs out every device.
function setAuthCookie(res, user) {
  const token = jwt.sign({ sub: String(user._id), v: user.tokenVersion || 0 }, secret(), { expiresIn: '7d' });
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
    if (!user || user.status !== 'active') return null;
    if ((payload.v || 0) !== (user.tokenVersion || 0)) return null;
    return user;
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

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access is required.' });
  }
  return next();
}

function requireVerified(req, res, next) {
  if (!req.user || !req.user.emailVerified) {
    return res.status(403).json({ error: 'Please verify your email address first. Use the banner at the top of the page to get a new link.' });
  }
  return next();
}

module.exports = { COOKIE, setAuthCookie, clearAuthCookie, optionalAuth, requireAuth, requireAdmin, requireVerified };
