const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { setAuthCookie, clearAuthCookie } = require('../middleware/auth');

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const str = (v) => (typeof v === 'string' ? v : '');
const publicUser = (u) => ({ id: u._id, displayName: u.displayName, email: u.email, role: u.role });

async function register(req, res) {
  const displayName = str(req.body.displayName).trim();
  const email = str(req.body.email).trim().toLowerCase();
  const password = str(req.body.password);

  if (displayName.length < 1 || displayName.length > 60) {
    return res.status(400).json({ error: 'Please enter a name (up to 60 characters).' });
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be 8 to 128 characters long.' });
  }

  try {
    if (await User.findOne({ email })) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ displayName, email, passwordHash });
    setAuthCookie(res, user._id);
    return res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    console.error('Register error:', err.message);
    return res.status(500).json({ error: 'Could not create the account. Please try again.' });
  }
}

async function login(req, res) {
  const email = str(req.body.email).trim().toLowerCase();
  const password = str(req.body.password);
  const failure = { error: 'Incorrect email or password.' };

  try {
    const user = email ? await User.findOne({ email }) : null;
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok || user.status !== 'active') {
      return res.status(401).json(failure);
    }
    setAuthCookie(res, user._id);
    return res.json({ user: publicUser(user) });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Could not log in. Please try again.' });
  }
}

function logout(req, res) {
  clearAuthCookie(res);
  res.json({ ok: true });
}

function me(req, res) {
  res.json({ user: req.user ? publicUser(req.user) : null });
}

module.exports = { register, login, logout, me };
