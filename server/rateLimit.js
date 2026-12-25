// Request limits per visitor address. Keeps bots from guessing passwords, spamming sign-ups,
// tickets and reviews, or hammering the API.
// Behind a host/proxy (Render, Railway, Cloudflare...) set TRUST_PROXY=1 in .env, otherwise every
// visitor looks like the same address and the limits hit everybody at once.
const rateLimit = require('express-rate-limit');

const make = (windowMs, limit, message, extra = {}) => rateLimit({
  windowMs,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message },
  ...extra,
});

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

module.exports = {
  // Everything under /api (generous: many phones share one address on mobile networks).
  api: make(15 * MIN, 1500, 'Too many requests. Please wait a few minutes and try again.', { skip: (req) => req.method === 'GET' && /\/image(\/\d+)?$/.test(req.path) }),
  // Sign in: only failed attempts count. Per address, and per address + email so one account cannot be guessed.
  loginIp: make(15 * MIN, 60, 'Too many sign-in attempts. Please try again in 15 minutes.', { skipSuccessfulRequests: true }),
  loginAccount: make(15 * MIN, 8, 'Too many wrong passwords for this account. Please try again in 15 minutes.', {
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${req.ip}|${String(req.body?.email || '').toLowerCase().slice(0, 254)}`,
  }),
  register: make(HOUR, 15, 'Too many accounts created from this connection. Please try again later.'),
  passwordReset: make(HOUR, 5, 'Too many reset requests. Please try again in an hour.', {
    keyGenerator: (req) => `${req.ip}|${String(req.body?.email || '').toLowerCase().slice(0, 254)}`,
  }),
  coupon: make(15 * MIN, 30, 'Too many coupon tries. Please wait a few minutes.'),
  accountChange: make(15 * MIN, 20, 'Too many changes. Please try again in a few minutes.'),
  unsubscribe: make(HOUR, 30, 'Too many requests. Please try again later.'),
  order: make(HOUR, 20, 'Too many orders from this connection. Please try again later.'),
  ticket: make(HOUR, 20, 'Too many support messages. Please try again later.'),
  review: make(HOUR, 30, 'Too many reviews. Please try again later.'),
  mailSend: make(HOUR, 6, 'Email sending limit reached. Please try again in an hour.'),
};
