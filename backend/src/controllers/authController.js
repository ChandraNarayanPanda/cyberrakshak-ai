const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { T, query, isUniqueViolation } = require('../config/db');
const { setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { newToken, hashToken } = require('../utils/tokens');
const { passwordProblem } = require('../utils/password');
const { sendMail } = require('../services/mailer');
const logger = require('../utils/logger');

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const MAX_FAILS = 8;
const LOCK_MS = 15 * 60 * 1000;
const VERIFY_MS = 24 * 60 * 60 * 1000;
const RESET_MS = 60 * 60 * 1000;
const GENERIC_FORGOT = 'If an account exists for that email, we have sent a link to reset the password. Please check your inbox and spam folder.';
const LOGIN_FAILED = 'Incorrect email or password. After several wrong attempts, the account is locked for 15 minutes.';

const str = (v) => (typeof v === 'string' ? v : '');
const publicUser = (u) => ({ id: u.id, displayName: u.displayName, email: u.email, role: u.role, emailVerified: !!u.emailVerified });
const siteOrigin = () => (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim();

// Only the newest link of each kind works.
async function issueToken(user, type, ttlMs) {
  await query(`DELETE FROM ${T.authTokens} WHERE user_id = $1 AND type = $2`, [user.id, type]);
  const { raw, hash } = newToken();
  await query(
    `INSERT INTO ${T.authTokens} (user_id, type, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
    [user.id, type, hash, new Date(Date.now() + ttlMs)]
  );
  return raw;
}

async function sendVerification(user) {
  const raw = await issueToken(user, 'verify_email', VERIFY_MS);
  const link = `${siteOrigin()}/verify-email?token=${raw}`;
  await sendMail({
    to: user.email,
    subject: 'Verify your email for CyberRakshak AI',
    text: `Hi ${user.displayName},\n\nPlease confirm your email address by opening this link (valid for 24 hours):\n${link}\n\nIf you did not create this account, you can ignore this message.\n`,
  });
}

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
  const problem = passwordProblem(password, email);
  if (problem) return res.status(400).json({ error: problem });

  try {
    if (await User.findByEmail(email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ displayName, email, passwordHash });
    setAuthCookie(res, user);
    sendVerification(user).catch((err) => logger.error('could_not_send_the_verification_email', { message: err.message }));
    return res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    logger.error('register_error', { message: err.message });
    return res.status(500).json({ error: 'Could not create the account. Please try again.' });
  }
}

async function login(req, res) {
  const email = str(req.body.email).trim().toLowerCase();
  const password = str(req.body.password);

  try {
    const user = email ? await User.findByEmail(email) : null;

    // A locked account behaves like a wrong password, and still takes the same time.
    if (user && user.lockUntil && user.lockUntil > new Date()) {
      await bcrypt.compare(password, DUMMY_HASH);
      return res.status(401).json({ error: LOGIN_FAILED });
    }

    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok || user.status !== 'active') {
      if (user) await User.recordFailedLogin(user.id, MAX_FAILS, new Date(Date.now() + LOCK_MS));
      return res.status(401).json({ error: LOGIN_FAILED });
    }

    if (user.failedLogins || user.lockUntil) {
      await User.update(user.id, { failedLogins: 0, lockUntil: null });
    }
    setAuthCookie(res, user);
    return res.json({ user: publicUser(user) });
  } catch (err) {
    logger.error('login_error', { message: err.message });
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

async function verifyEmail(req, res) {
  const token = str((req.body || {}).token);
  if (!token || token.length > 200) {
    return res.status(400).json({ error: 'This link is not valid. Please request a new one.' });
  }
  try {
    // Deleting and reading in one step means a link can only ever be used once.
    const { rows } = await query(
      `DELETE FROM ${T.authTokens} WHERE token_hash = $1 AND type = 'verify_email' RETURNING user_id, expires_at`,
      [hashToken(token)]
    );
    const doc = rows[0];
    if (!doc || doc.expires_at < new Date()) {
      return res.status(400).json({ error: 'This link is invalid or has expired. Please request a new one.' });
    }
    await User.update(doc.user_id, { emailVerified: true });
    return res.json({ ok: true });
  } catch (err) {
    logger.error('verify_email_error', { message: err.message });
    return res.status(500).json({ error: 'Could not verify your email. Please try again.' });
  }
}

async function resendVerification(req, res) {
  if (req.user.emailVerified) {
    return res.json({ ok: true, message: 'Your email address is already verified.' });
  }
  try {
    await sendVerification(req.user);
    return res.json({ ok: true, message: 'We sent you a new link. Please check your inbox and spam folder.' });
  } catch (err) {
    logger.error('resend_verification_error', { message: err.message });
    return res.status(503).json({ error: 'We could not send the email right now. Please try again later.' });
  }
}

async function forgotPassword(req, res) {
  const email = str((req.body || {}).email).trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  // The answer is the same whether or not the account exists.
  res.json({ ok: true, message: GENERIC_FORGOT });

  setImmediate(async () => {
    try {
      const user = await User.findByEmail(email);
      if (!user || user.status !== 'active') return;
      const raw = await issueToken(user, 'reset_password', RESET_MS);
      const link = `${siteOrigin()}/reset-password?token=${raw}`;
      await sendMail({
        to: user.email,
        subject: 'Reset your CyberRakshak AI password',
        text: `Hi ${user.displayName},\n\nWe received a request to reset your password. Open this link within 1 hour:\n${link}\n\nIf you did not ask for this, you can ignore this message. Your password will not change.\n`,
      });
    } catch (err) {
      logger.error('reset_email_error', { message: err.message });
    }
  });
}

async function resetPassword(req, res) {
  const body = req.body || {};
  const token = str(body.token);
  const password = str(body.password);
  if (!token || token.length > 200) {
    return res.status(400).json({ error: 'This link is not valid. Please request a new one.' });
  }
  try {
    const { rows } = await query(
      `SELECT user_id, expires_at FROM ${T.authTokens} WHERE token_hash = $1 AND type = 'reset_password'`,
      [hashToken(token)]
    );
    const doc = rows[0];
    if (!doc || doc.expires_at < new Date()) {
      return res.status(400).json({ error: 'This link is invalid or has expired. Please request a new one.' });
    }
    const user = await User.findById(doc.user_id);
    if (!user || user.status !== 'active') {
      return res.status(400).json({ error: 'This link is invalid or has expired. Please request a new one.' });
    }
    const problem = passwordProblem(password, user.email);
    if (problem) return res.status(400).json({ error: problem });

    await User.update(
      user.id,
      {
        passwordHash: await bcrypt.hash(password, 12),
        emailVerified: true, // reading the email proves control of it
        failedLogins: 0,
        lockUntil: null,
      },
      { bumpTokenVersion: true } // signs out every device
    );
    await query(`DELETE FROM ${T.authTokens} WHERE user_id = $1 AND type = 'reset_password'`, [user.id]);
    clearAuthCookie(res);
    return res.json({ ok: true });
  } catch (err) {
    logger.error('reset_password_error', { message: err.message });
    return res.status(500).json({ error: 'Could not reset the password. Please try again.' });
  }
}

async function changePassword(req, res) {
  const body = req.body || {};
  const current = str(body.currentPassword);
  const next = str(body.newPassword);
  try {
    const ok = await bcrypt.compare(current, req.user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Your current password is not correct.' });
    const problem = passwordProblem(next, req.user.email);
    if (problem) return res.status(400).json({ error: problem });
    if (next === current) return res.status(400).json({ error: 'Please choose a new password that is different from the old one.' });

    // Signs out other devices.
    const user = await User.update(req.user.id, { passwordHash: await bcrypt.hash(next, 12) }, { bumpTokenVersion: true });
    setAuthCookie(res, user); // keep this device signed in
    return res.json({ ok: true });
  } catch (err) {
    logger.error('change_password_error', { message: err.message });
    return res.status(500).json({ error: 'Could not change the password. Please try again.' });
  }
}

async function logoutAll(req, res) {
  await User.update(req.user.id, {}, { bumpTokenVersion: true });
  clearAuthCookie(res);
  res.json({ ok: true });
}

module.exports = { register, login, logout, me, verifyEmail, resendVerification, forgotPassword, resetPassword, changePassword, logoutAll };
