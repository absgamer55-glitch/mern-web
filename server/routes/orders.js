const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const { protect, adminOnly } = require('../middleware/auth');
const { getMethods, publicMethods } = require('../payments');
const safepay = require('../safepay');
const crypto = require('crypto');
const { COURIERS } = require('../couriers');

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

router.use('/cart', require('./cart')); // the signed-in customer's cart, stored in the database

// Which payment methods can be used (public, shown at checkout).
router.get('/payment-methods', (req, res) => res.json(publicMethods()));

// Place an order. Prices come from the database, never from the browser.
router.post('/', protect, async (req, res, next) => {
  try {
    const { items, shipping, paymentMethod = 'cod', transactionId, payerNumber } = req.body;
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: 'Your cart is empty' });
    if (!shipping?.name || !shipping?.phone || !shipping?.address || !shipping?.city)
      return res.status(400).json({ message: 'Fill in all delivery details' });

    const method = getMethods().find((m) => m.id === paymentMethod);
    if (!method || !method.enabled) return res.status(400).json({ message: 'Choose an available payment method' });

    let paymentStatus = 'unpaid';
    let tid = '';
    if (method.kind === 'wallet') {
      tid = String(transactionId || '').trim().toUpperCase();
      if (tid.length < 6) return res.status(400).json({ message: 'Enter the transaction ID from your payment message' });
      if (await Order.findOne({ transactionId: tid }))
        return res.status(409).json({ message: 'That transaction ID was already used on another order' });
      paymentStatus = 'awaiting_verification';
    }

    const lines = [];
    let total = 0;
    for (const it of items) {
      const p = await Product.findById(it.product);
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      if (!p) return res.status(400).json({ message: 'A fragrance in your cart no longer exists' });
      if (p.stock < qty) return res.status(400).json({ message: `${p.name}: only ${p.stock} left` });
      lines.push({ product: p._id, name: p.name, price: p.price, qty });
      total += p.price * qty;
    }
    for (const l of lines) await Product.findByIdAndUpdate(l.product, { $inc: { stock: -l.qty } });
    const order = await Order.create({
      user: req.user._id, items: lines, total, shipping,
      paymentMethod: method.id, paymentStatus, transactionId: tid, payerNumber: String(payerNumber || '').trim(),
    });
    await Cart.deleteOne({ user: req.user._id }); // the order is placed, so the cart is empty
    res.status(201).json(order);
  } catch (e) { next(e); }
});

// Card orders: start the payment and send the customer to the secure checkout page.
router.post('/:id/pay', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order || order.paymentMethod !== 'card') return res.status(404).json({ message: 'Order not found' });
    if (order.paymentStatus === 'paid') return res.status(400).json({ message: 'This order is already paid' });
    if (order.status === 'cancelled') return res.status(400).json({ message: 'This order was cancelled' });
    if (!safepay.configured()) return res.status(503).json({ message: 'Card payment is not available right now' });

    const { tracker, url } = await safepay.createCheckout(order, {
      redirectUrl: `${clientUrl()}/payment/result/${order._id}`,
      cancelUrl: `${clientUrl()}/payment/cancelled/${order._id}`,
    });
    order.paymentRef = tracker;
    await order.save();
    res.json({ url });
  } catch (e) {
    console.error('Safepay error:', e?.message || e);
    res.status(502).json({ message: 'Could not start the card payment. Please try again.' });
  }
});

// Ask Safepay (server to server) whether the card payment went through. Never trusts the browser.
router.post('/:id/verify-payment', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order || order.paymentMethod !== 'card') return res.status(404).json({ message: 'Order not found' });
    if (order.paymentStatus === 'paid') return res.json({ order, paid: true });
    if (!order.paymentRef) return res.json({ order, paid: false, state: 'NOT_STARTED' });

    const { state, amount, currency } = await safepay.fetchState(order.paymentRef);
    if (state === 'TRACKER_ENDED') {
      // The amount Safepay took must match this order.
      if (amount !== undefined && currency === 'PKR' && Number(amount) !== Math.round(order.total * 100)) {
        order.paymentStatus = 'awaiting_verification';
        await order.save();
        return res.json({ order, paid: false, state, mismatch: true });
      }
      order.paymentStatus = 'paid';
      await order.save();
      return res.json({ order, paid: true, state });
    }
    res.json({ order, paid: false, state });
  } catch (e) {
    console.error('Safepay verify error:', e?.message || e);
    res.status(502).json({ message: 'Could not check the payment yet. Please try again in a moment.' });
  }
});

router.get('/mine', protect, async (req, res, next) => {
  try { res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 })); } catch (e) { next(e); }
});

router.get('/', protect, adminOnly, async (req, res, next) => {
  try { res.json(await Order.find().populate('user', 'name email').sort({ createdAt: -1 })); } catch (e) { next(e); }
});

router.put('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const o = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true })
      .populate('user', 'name email');
    if (!o) return res.status(404).json({ message: 'Order not found' });
    res.json(o);
  } catch (e) { next(e); }
});

// Admin confirms (or rejects) a payment.
router.put('/:id/payment', protect, adminOnly, async (req, res, next) => {
  try {
    const o = await Order.findByIdAndUpdate(req.params.id, { paymentStatus: req.body.paymentStatus }, { new: true, runValidators: true })
      .populate('user', 'name email');
    if (!o) return res.status(404).json({ message: 'Order not found' });
    res.json(o);
  } catch (e) { next(e); }
});

// ---------- Zelvo Express webhook ----------
// Zelvo calls this when a parcel is booked. It carries the CN (tracking) number and our order reference.
// The signature header is an HMAC-SHA256 of the raw request body, made with the signing secret.
function validZelvoSignature(req) {
  const secret = process.env.ZELVO_WEBHOOK_SECRET;
  const sig = String(req.get('X-Zelvo-Signature') || '').trim().replace(/^sha256=/i, '');
  if (!secret || !req.rawBody || !sig) return false;
  const hex = crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
  const b64 = crypto.createHmac('sha256', secret).update(req.rawBody).digest('base64');
  const safeEqual = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  return safeEqual(hex, sig.toLowerCase()) || safeEqual(b64, sig);
}

// The reference we give Zelvo is the 6-character order code (as shown in Admin), or the full order id.
async function findOrderByRef(ref) {
  const r = String(ref || '').trim();
  if (/^[0-9a-f]{24}$/i.test(r)) return Order.findById(r);
  const m = r.match(/([0-9a-f]{6})\s*$/i);
  if (!m) return null;
  const found = await Order.find({
    $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: `${m[1]}$`, options: 'i' } },
  }).limit(2);
  return found.length === 1 ? found[0] : null;
}

router.post('/zelvo-webhook', async (req, res) => {
  try {
    if (!process.env.ZELVO_WEBHOOK_SECRET) return res.status(503).json({ message: 'Zelvo webhook is not set up on this server' });
    if (!req.rawBody) {
      console.error('Zelvo webhook: raw body missing. Update express.json() in server/index.js (see README).');
      return res.status(500).json({ message: 'Server setup incomplete' });
    }
    if (!validZelvoSignature(req)) return res.status(401).json({ message: 'Invalid signature' });

    const { event, data = {} } = req.body || {};
    if (event !== 'order.booked' || !data.cn_number) {
      console.log(`Zelvo webhook received and ignored (event: ${event || 'none'}, cn: ${data.cn_number || 'none'})`);
      return res.json({ ok: true, ignored: true });
    }

    const order = await findOrderByRef(data.order_reference);
    if (!order) {
      // Answer 200 anyway so Zelvo does not keep retrying a reference we do not know.
      console.warn(`Zelvo webhook: no order matches reference "${data.order_reference}"`);
      return res.json({ ok: true, matched: false });
    }

    const cn = String(data.cn_number).trim();
    if (order.trackingNumber !== cn) { // retries of the same event change nothing
      order.courier = 'zelvo';
      order.trackingNumber = cn;
      order.carrier = String(data.courier_name || '').trim();
      order.trackingEvents.push({
        status: 'booked',
        message: `Parcel booked${order.carrier ? ` with ${order.carrier}` : ''} through ${COURIERS.zelvo.name}`,
      });
      if (['pending', 'confirmed'].includes(order.status)) order.status = 'shipped';
      await order.save();
    }
    res.json({ ok: true, matched: true });
  } catch (e) {
    console.error('Zelvo webhook error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin saves the courier's tracking number. The order is then marked as shipped.
router.put('/:id/tracking', protect, adminOnly, async (req, res, next) => {
  try {
    const courier = req.body.courier || 'zelvo';
    const tn = String(req.body.trackingNumber || '').trim();
    if (!COURIERS[courier]) return res.status(400).json({ message: 'Unknown courier' });

    const o = await Order.findById(req.params.id);
    if (!o) return res.status(404).json({ message: 'Order not found' });
    o.courier = tn ? courier : '';
    o.trackingNumber = tn;
    if (tn && ['pending', 'confirmed'].includes(o.status)) {
      o.status = 'shipped';
      o.trackingEvents.push({ status: 'shipped', message: `Handed to ${COURIERS[courier].name}` });
    }
    await o.save();
    res.json(await Order.findById(o._id).populate('user', 'name email'));
  } catch (e) { next(e); }
});

module.exports = router;
