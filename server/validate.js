// Small input checks used by every route. They never trust what the browser sends:
// wrong type, too long, out of range -> a clear 400 message instead of a crash or bad data.
const mongoose = require('mongoose');

class InputError extends Error {
  constructor(message) { super(message); this.name = 'InputError'; this.status = 400; }
}
const fail = (message) => { throw new InputError(message); };

// Text only (never an object like { $ne: null }), trimmed, control characters removed, length limited.
function text(v, label, { min = 0, max = 200, required = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) fail(`${label} is required`);
    return '';
  }
  if (typeof v !== 'string') fail(`${label} is not valid`);
  // eslint-disable-next-line no-control-regex
  const t = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !t) fail(`${label} is required`);
  if (t && t.length < min) fail(`${label} must be at least ${min} characters`);
  if (t.length > max) fail(`${label} is too long (max ${max} characters)`);
  return t;
}

// One line only (no line breaks), for names, subjects and similar.
function line(v, label, opts) {
  const t = text(v, label, opts);
  if (/[\r\n]/.test(t)) fail(`${label} must be on one line`);
  return t;
}

function email(v, label = 'Email') {
  const t = line(v, label, { required: true, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) fail('Enter a valid email address');
  return t;
}

// bcrypt only reads the first 72 bytes, so longer passwords are refused instead of silently cut.
function password(v, label = 'Password') {
  if (typeof v !== 'string') fail(`${label} is required`);
  if (v.length < 8) fail(`${label} needs at least 8 characters`);
  if (Buffer.byteLength(v) > 72) fail(`${label} is too long (max 72 characters)`);
  return v;
}

function phone(v, label = 'Phone number') {
  const t = line(v, label, { required: true, max: 20 });
  const digits = t.replace(/\D/g, '');
  if (!/^[+\d\s()-]+$/.test(t) || digits.length < 10 || digits.length > 15) fail('Enter a valid phone number');
  return t;
}

const isId = (v) => (typeof v === 'string' || v instanceof mongoose.Types.ObjectId)
  && String(v).length === 24 && mongoose.isValidObjectId(String(v));
function objectId(v, label = 'Item') {
  if (!isId(v)) fail(`${label} is not valid`);
  return String(v);
}

function int(v, label, { min = 0, max = 1e9, fallback } = {}) {
  if ((v === undefined || v === null || v === '') && fallback !== undefined) return fallback;
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+$/.test(v.trim()) ? Number(v) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) fail(`${label} must be a whole number from ${min} to ${max}`);
  return n;
}

function num(v, label, { min = 0, max = 1e9 } = {}) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) fail(`${label} must be a number from ${min} to ${max}`);
  return n;
}

function oneOf(v, list, label) {
  if (!list.includes(v)) fail(`${label} is not valid`);
  return v;
}

// true only for a real boolean true (so a missing or odd value is never counted as consent).
const flag = (v) => v === true;

// router.param('id', idParam): a bad id in the address gives 404 instead of a database error.
const idParam = (req, res, next, value) => (isId(value) ? next() : res.status(404).json({ message: 'Not found' }));

module.exports = { InputError, fail, text, line, email, password, phone, objectId, int, num, oneOf, flag, idParam, isId };
