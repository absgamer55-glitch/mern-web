const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');
const meta = require('../meta');

// Only these shop events may be sent from the browser. Purchase is sent by the server itself.
const ALLOWED = new Set(['ViewContent', 'AddToCart', 'InitiateCheckout']);
const isId = (s) => /^[a-f0-9]{24}$/i.test(String(s || ''));

// If the visitor is signed in we can send a hashed email/phone too (better matching). Guests still work.
async function optionalUser(req) {
  try {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) return null;
    const { id } = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    return await User.findById(id).select('name email');
  } catch { return null; }
}

router.post('/event', async (req, res) => {
  // Always answer quickly and never show errors: tracking must not affect the shop.
  res.status(204).end();
  try {
    if (!meta.configured()) return;
    const b = req.body || {};
    if (!ALLOWED.has(b.event)) return;
    const eventId = String(b.eventId || '').slice(0, 80);
    if (!eventId) return;

    const wanted = (Array.isArray(b.contents) ? b.contents : []).slice(0, 30)
      .filter((c) => isId(c?.id)).map((c) => ({ id: String(c.id), qty: Math.min(50, Math.max(1, parseInt(c.qty, 10) || 1)) }));
    if (!wanted.length) return;

    // Prices come from the database, not the browser.
    const prods = await Product.find({ _id: { $in: wanted.map((w) => w.id) } }).select('price');
    const price = new Map(prods.map((p) => [String(p._id), p.price]));
    const contents = wanted.filter((w) => price.has(w.id)).map((w) => ({ id: w.id, quantity: w.qty, item_price: price.get(w.id) }));
    if (!contents.length) return;

    const custom = {
      currency: 'PKR',
      value: contents.reduce((n, c) => n + c.quantity * c.item_price, 0),
      content_type: 'product',
      content_ids: contents.map((c) => c.id),
      contents,
      num_items: contents.reduce((n, c) => n + c.quantity, 0),
    };
    await meta.sendEvent({
      name: b.event, eventId, url: b.url, user: await optionalUser(req),
      fbp: b.fbp, fbc: b.fbc, req, custom,
    });
  } catch (e) { console.warn('Meta event route:', e?.message || e); }
});

module.exports = router;
