const crypto = require('crypto');

const TYPES = ['url', 'phone', 'upi', 'email'];
const UPI_RE = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,63}$/;
const EMAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

// A keyed hash, so phone numbers and similar values cannot be recovered from the database.
function hashIndicator(type, value) {
  const key = process.env.COMMUNITY_HASH_KEY || process.env.JWT_SECRET || '';
  return crypto.createHmac('sha256', key).update(`${type}:${value}`).digest('hex');
}

function maskLocal(local, keep) {
  return local.slice(0, keep) + '****';
}

function normalizeUrl(raw) {
  let text = String(raw).trim();
  if (!text || /\s/.test(text) || text.length > 2048) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = 'http://' + text;
  let u;
  try {
    u = new URL(text);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  if (!host || !host.includes('.') || host.length > 253) return null;
  // Query strings and fragments can hold tokens or personal data, so they are dropped.
  const path = u.pathname.replace(/\/+$/, '').slice(0, 100);
  const shownPath = path.length > 40 ? path.slice(0, 40) + '…' : path;
  return { value: host + path, display: host.replace(/\./g, '[.]') + shownPath };
}

function normalizePhone(raw) {
  let d = String(raw).replace(/[\s()-]/g, '');
  if (!/^\+?\d{10,15}$/.test(d)) return null;
  d = d.replace(/^\+/, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10 && !/^[6-9]/.test(d)) return null;
  const display = d.length === 10 ? d.slice(0, 2) + '******' + d.slice(-2) : d.slice(0, 3) + '*'.repeat(Math.max(d.length - 5, 1)) + d.slice(-2);
  return { value: d, display };
}

function normalizeUpi(raw) {
  const v = String(raw).trim().toLowerCase();
  if (!UPI_RE.test(v)) return null;
  const [local, handle] = v.split('@');
  return { value: v, display: maskLocal(local, 2) + '@' + handle };
}

function normalizeEmail(raw) {
  const v = String(raw).trim().toLowerCase();
  if (v.length > 254 || !EMAIL_RE.test(v)) return null;
  const [local, domain] = v.split('@');
  return { value: v, display: maskLocal(local, 2) + '@' + domain };
}

function normalize(type, raw) {
  if (typeof raw !== 'string') return null;
  switch (type) {
    case 'url': return normalizeUrl(raw);
    case 'phone': return normalizePhone(raw);
    case 'upi': return normalizeUpi(raw);
    case 'email': return normalizeEmail(raw);
    default: return null;
  }
}

// Free text from users: hide long numbers and email addresses, cap the length.
function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\d{6,}/g, '******')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email hidden]')
    .slice(0, max);
}

module.exports = { TYPES, hashIndicator, normalize, cleanText };
