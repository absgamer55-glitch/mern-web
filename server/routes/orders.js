const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const { protect, adminOnly } = require('../middleware/auth');
const { getMethods, publicMethods } = require('../payments');
const safepay = require('../safepay');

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

module.exports = router;
