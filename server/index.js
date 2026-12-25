const dns = require('dns');

// Force Node.js to use Google Public DNS
dns.setServers(['1.1.1.1', '8.8.8.8']);



require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const limit = require('./rateLimit');
const Campaign = require('./models/Campaign');

const compression = require('compression');
const { clearOnChange } = require('./cache');

const app = express();
app.use(compression()); // Brotli / Gzip, before every route
app.disable('x-powered-by');
// Basic security headers (this API only returns JSON, so the rules can be strict).
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Permissions-Policy': 'geolocation=(), camera=(), microphone=()',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    ...(req.secure ? { 'Strict-Transport-Security': 'max-age=15552000; includeSubDomains' } : {}),
  });
  next();
});
// Tell the owner about weak secrets when the server starts.
if ((process.env.JWT_SECRET || '').length < 32) console.warn('WARNING: JWT_SECRET is short. Use a random value of 32+ characters.');
if (/^(admin|password|12345)/i.test(process.env.ADMIN_PASSWORD || '') || (process.env.ADMIN_PASSWORD || '').length < 10) console.warn('WARNING: ADMIN_PASSWORD is weak. Change it, then restart the server.');
// Behind a host or proxy (Render, Railway, Cloudflare...) set TRUST_PROXY=1 so each visitor gets their own rate limit.
if (process.env.TRUST_PROXY) app.set('trust proxy', /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', maxAge: 600 }));
app.set('etag', false); // API answers are never cached, so browsers never get stale 304 replies
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api', limit.api);
app.use(['/api/products', '/api/settings', '/api/orders', '/api/admin'], clearOnChange); // not cart or sign-in
app.use('/api/products', express.json({ limit: '10mb' })); // only the admin's product / banner photos are big
app.use(express.json({ limit: '100kb' })); // everything else stays small

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/tickets', require('./routes/tickets'));
app.use('/api/marketing', require('./routes/marketing'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/content', require('./routes/content'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// One place that turns errors into a clear answer. Real server faults are logged but their details are not shown to visitors.
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That is too large to send' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request could not be read' });
  if (err.name === 'InputError') return res.status(400).json({ message: err.message });
  if (err.name === 'ValidationError' && err.errors) return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Something in your request is not valid' });
  if (err.code === 11000) return res.status(409).json({ message: 'That already exists' });
  const status = err.status && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 && process.env.NODE_ENV === 'production' ? 'Server error' : err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await Campaign.updateMany({ status: 'sending' }, { status: 'interrupted' }); // the server restarted in the middle of a send
    app.listen(PORT, () => console.log(`API running on :${PORT}`));
  })
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
