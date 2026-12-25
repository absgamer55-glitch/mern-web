const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Setting = require('../models/Setting');
const { withStock, changeStock, partIds } = require('../stock');
const capi = require('../capi');
const Coupon = require('../models/Coupon');

const PROVINCES = ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Azad Kashmir', 'Gilgit-Baltistan'];

// Tells Meta about the purchase once (COD / wallet at checkout, card once it is really paid).
async function sendPurchase(order, req) {
  if (order.purchaseSent || !capi.enabled()) return;
  const ok = await capi.purchase(order, { email: req.user?.email, ip: req.ip, userAgent: req.get('user-agent'), fbp: String(req.body?.fbp || '').slice(0, 100), fbc: String(req.body?.fbc || '').slice(0, 200) });
  if (ok) { order.purchaseSent = true; await order.save(); }
}
const { protect, adminOnly } = require('../middleware/auth');
const { getMethods, publicMethods } = require('../payments');
const safepay = require('../safepay');
const { COURIERS } = require('../couriers');
const iw = require('../instaworld');
const v = require('../validate');
const limit = require('../rateLimit');

const DEFAULT_WEIGHT_G = 300; // used for old orders/products that have no weight saved

// Weight in kg of ONE bottle for every order line (Insta World wants `kg` on each item).
// Older orders have no weight on their lines, so use the product's current weight.
async function itemWeightsKg(order) {
  const out = [];
  for (const it of order.items) {
    let w = Number(it.weight);
    if (!(w > 0)) {
      const p = it.product ? await Product.findById(it.product).select('weight') : null;
      w = p && p.weight > 0 ? p.weight : DEFAULT_WEIGHT_G;
    }
    out.push(Math.round(w) / 1000);
  }
  return out;
}

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

router.use('/cart', require('./cart')); // the signed-in customer's cart, stored in the database
router.param('id', v.idParam); // a bad order id in the address is a 404, not a crash

// Which payment methods can be used (public, shown at checkout).
router.get('/payment-methods', (req, res) => res.json(publicMethods()));

// Place an order. Prices come from the database, never from the browser.
router.post('/', protect, limit.order, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!Array.isArray(body.items) || !body.items.length) return res.status(400).json({ message: 'Your cart is empty' });
    if (body.items.length > 30) return res.status(400).json({ message: 'Too many different items in one order' });
    const items = body.items.map((it) => ({ product: v.objectId(it?.product, 'A fragrance in your cart'), qty: v.int(it?.qty, 'Quantity', { min: 1, max: 50, fallback: 1 }) }));
    const sh = body.shipping || {};
    const shipping = {
      name: v.line(sh.name, 'Full name', { required: true, min: 2, max: 80 }),
      phone: v.phone(sh.phone),
      address: v.text(sh.address, 'Address', { required: true, min: 6, max: 250 }),
      city: v.line(sh.city, 'City', { required: true, min: 2, max: 60 }),
      province: v.oneOf(sh.province, PROVINCES, 'Province'),
    };
    const paymentMethod = v.line(body.paymentMethod === undefined ? 'cod' : body.paymentMethod, 'Payment method', { required: true, max: 20 });
    const transactionId = v.line(body.transactionId, 'Transaction ID', { max: 40 });
    const payerNumber = v.line(body.payerNumber, 'Payer number', { max: 20 });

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
    const picked = []; // [product, qty] for every line, to take the stock out
    const fees = [];
    const setting = await Setting.store();
    const storeFee = Setting.feeOf(setting);
    let total = 0;
    for (const it of items) {
      const p = await Product.findById(it.product);
      const qty = it.qty;
      if (!p) return res.status(400).json({ message: 'A fragrance in your cart no longer exists' });
      await withStock(p); // a bundle pack's stock is the least of the perfumes inside
      if (p.stock < qty) return res.status(400).json({ message: `${p.name}: only ${p.stock} left` });
      picked.push([p, qty]);
      lines.push({ product: p._id, name: p.name, price: p.price, qty, weight: p.weight > 0 ? p.weight : DEFAULT_WEIGHT_G, cost: p.costPrice || 0 });
      total += p.price * qty;
      fees.push(p.deliveryFee ?? storeFee); // this fragrance's own fee, or the store default
    }
    // The delivery charge is decided here on the server (never taken from the browser).
    // One parcel: the highest fee among the fragrances, free when the order reaches the store's free-delivery amount.
    const coupon = body.coupon ? await Coupon.findOne({ code: String(body.coupon).toUpperCase().replace(/\s+/g, '').slice(0, 30) }) : null;
    if (body.coupon && !coupon) return res.status(400).json({ message: 'That coupon code is not valid' });
    const deal = coupon ? coupon.evaluate(total) : { ok: true, discount: 0, freeShipping: false };
    if (!deal.ok) return res.status(400).json({ message: deal.message });
    const deliveryFee = deal.freeShipping || (setting.freeOver > 0 && total >= setting.freeOver) ? 0 : Math.max(0, ...fees);
    // A perfume sold on its own and inside a pack in the same order must still be in stock.
    const need = new Map();
    for (const [p, qty] of picked) for (const id of p.isBundle ? partIds(p) : [String(p._id)]) need.set(id, (need.get(id) || 0) + qty);
    for (const x of await Product.find({ _id: { $in: [...need.keys()] } }).select('name stock'))
      if (x.stock < need.get(String(x._id))) return res.status(400).json({ message: `${x.name}: only ${x.stock} left` });
    for (const [p, qty] of picked) await changeStock(p, -qty);
    if (coupon) {
      // Count the use atomically, so a limited coupon cannot be used more times than allowed.
      const used = await Coupon.findOneAndUpdate(
        { _id: coupon._id, active: true, $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
        { $inc: { usedCount: 1 } }
      );
      if (!used) {
        for (const [p, qty] of picked) await changeStock(p, qty); // give the stock back
        return res.status(400).json({ message: 'This coupon has been fully used' });
      }
    }
    const order = await Order.create({
      user: req.user._id, items: lines, subtotal: total, deliveryFee, discount: deal.discount, coupon: coupon?.code || '',
      total: total - deal.discount + deliveryFee, shipping,
      paymentMethod: method.id, paymentStatus, transactionId: tid, payerNumber,
    });
    await Cart.deleteOne({ user: req.user._id }); // the order is placed, so the cart is empty
    if (method.id !== 'card') await sendPurchase(order, req); // a card order counts only once it is paid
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
      await sendPurchase(order, req);
      return res.json({ order, paid: true, state });
    }
    res.json({ order, paid: false, state });
  } catch (e) {
    console.error('Safepay verify error:', e?.message || e);
    res.status(502).json({ message: 'Could not check the payment yet. Please try again in a moment.' });
  }
});

router.get('/mine', protect, async (req, res, next) => {
  try { res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean()); } catch (e) { next(e); }
});

router.get('/', protect, adminOnly, async (req, res, next) => {
  try { res.json(await Order.find().populate('user', 'name email').sort({ createdAt: -1 }).lean()); } catch (e) { next(e); }
});

const STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'];
router.put('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const status = v.oneOf(req.body.status, STATUSES, 'Status');
    const o = await Order.findById(req.params.id).populate('user', 'name email');
    if (!o) return res.status(404).json({ message: 'Order not found' });
    const closing = status === 'cancelled' || status === 'returned';
    if (closing && !o.stockRestored) {
      // The bottles go back on the shelf, once.
      for (const it of o.items) {
        const p = it.product && await Product.findById(it.product).select('isBundle bundleItems');
        if (p) await changeStock(p, it.qty);
      }
      if (status === 'cancelled' && o.coupon) await Coupon.updateOne({ code: o.coupon, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
      o.stockRestored = true;
    } else if (!closing && o.stockRestored) {
      return res.status(400).json({ message: 'The stock of this order already went back to the shelf. Ask the customer to place a new order instead.' });
    }
    o.status = status;
    await o.save();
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

// ---------- Insta World ----------
const iwFail = (res, e) => {
  console.error('Insta World error:', e.code || '', e.message, e.requestId || '');
  const status = e.userError ? 422 : e.code === 'not_configured' ? 503 : 502;
  return res.status(status).json({ message: iw.friendly(e) });
};
const withUser = (id) => Order.findById(id).populate('user', 'name email');

// City names Insta World delivers to (used for suggestions at checkout).
router.get('/cities', async (req, res) => {
  try { res.json(iw.configured() ? await iw.cityNames() : []); } catch { res.json([]); }
});

// Admin: update every Insta World parcel that changed recently, in one call.
router.post('/instaworld/sync', protect, adminOnly, async (req, res) => {
  try {
    const rows = await iw.listUpdatedSince(new Date(Date.now() - 48 * 3600 * 1000).toISOString());
    const orders = await Order.find({ courier: 'instaworld', trackingNumber: { $in: rows.map((r) => r.tracking_number) } });
    let updated = 0;
    for (const order of orders) {
      const row = rows.find((r) => r.tracking_number === order.trackingNumber);
      const before = order.courierStatus;
      if (iw.applyShipment(order, row)) {
        if (order.courierStatus !== before) iw.noteStatusChange(order, order.courierStatus);
        order.trackingSyncedAt = new Date();
        await order.save();
        updated += 1;
      }
    }
    res.json({ checked: rows.length, updated });
  } catch (e) { iwFail(res, e); }
});

// Admin: book the parcel with Insta World and save the tracking number.
router.post('/:id/book-instaworld', protect, adminOnly, async (req, res, next) => {
  try {
    if (!iw.configured()) return iwFail(res, Object.assign(new Error('Insta World is not connected. Add INSTAWORLD_API_KEY to the server settings.'), { code: 'not_configured' }));
    const order = await Order.findById(req.params.id).populate('user', 'email');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.trackingNumber) return res.status(400).json({ message: `This order already has tracking number ${order.trackingNumber}.` });
    if (order.status === 'cancelled') return res.status(400).json({ message: 'This order was cancelled.' });

    let shipment;
    try { shipment = await iw.createShipment(order, order.user?.email, await itemWeightsKg(order)); } catch (e) { return iwFail(res, e); }
    const tn = shipment?.tracking_number;
    if (!tn) return res.status(502).json({ message: 'Insta World did not return a tracking number, so nothing was saved. Try again.' });

    order.courier = 'instaworld';
    order.trackingNumber = tn;
    iw.applyShipment(order, shipment);
    order.trackingEvents.push({
      status: 'BOOKED',
      message: `Parcel booked${order.carrier ? ` with ${order.carrier}` : ''} through ${COURIERS.instaworld.name}`,
      ref: 'local:booked',
    });
    if (['pending', 'confirmed'].includes(order.status)) order.status = 'shipped';
    order.trackingSyncedAt = new Date();
    await order.save();
    res.json(await withUser(order._id));
  } catch (e) { next(e); }
});

// Customer (own order) or admin: pull the latest status and history from Insta World.
router.post('/:id/refresh-tracking', protect, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const order = await Order.findById(req.params.id);
    if (!order || (!isAdmin && String(order.user) !== String(req.user._id))) return res.status(404).json({ message: 'Order not found' });
    const out = async () => (isAdmin ? withUser(order._id) : order);

    if (order.courier !== 'instaworld' || !order.trackingNumber || !iw.configured()) return res.json(await out());
    if (!isAdmin) {
      const done = ['delivered', 'returned', 'cancelled'].includes(order.status);
      const fresh = order.trackingSyncedAt && Date.now() - order.trackingSyncedAt < 5 * 60 * 1000;
      if (done || fresh) return res.json(await out());
    }

    try {
      const [shipment, events] = await Promise.all([iw.getShipment(order.trackingNumber), iw.getEvents(order.trackingNumber)]);
      iw.applyShipment(order, shipment);
      iw.applyEvents(order, events);
      order.trackingSyncedAt = new Date();
      await order.save();
    } catch (e) {
      if (isAdmin) return iwFail(res, e);
      console.error('Insta World refresh failed:', e.code || '', e.message); // customers just keep what they had
    }
    res.json(await out());
  } catch (e) { next(e); }
});

// Admin: the printable AWB label (PDF).
router.get('/:id/awb', protect, adminOnly, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.courier !== 'instaworld' || !order.trackingNumber) return res.status(404).json({ message: 'No Insta World parcel on this order' });
    try {
      const pdf = await iw.fetchAwb(order.trackingNumber);
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', `inline; filename="${order.trackingNumber}.pdf"`);
      res.send(pdf);
    } catch (e) { iwFail(res, e); }
  } catch (e) { next(e); }
});

// Customer: cancel their own order, only before it is shipped. The reason is saved and the stock goes back.
const CANCEL_REASONS = ['Ordered by mistake', 'Found a better price', 'Delivery is taking too long', 'Want to change the address or items', 'Other'];
router.post('/:id/cancel', protect, async (req, res, next) => {
  try {
    const reason = v.oneOf(req.body?.reason, CANCEL_REASONS, 'Reason');
    const note = v.text(req.body?.note || '', 'Details', { max: 300 });
    if (reason === 'Other' && note.length < 3) return res.status(400).json({ message: 'Please tell us the reason' });
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: { $in: ['pending', 'confirmed'] }, trackingNumber: '' },
      { $set: { status: 'cancelled', stockRestored: true, cancelReason: reason, cancelNote: note, cancelledBy: 'customer', cancelledAt: new Date() },
        $push: { trackingEvents: { status: 'CANCELLED', message: `Cancelled by customer: ${reason}`, ref: 'local:customer-cancel' } } },
      { new: true }
    );
    if (!order) {
      const o = await Order.findOne({ _id: req.params.id, user: req.user._id }).select('status');
      if (!o) return res.status(404).json({ message: 'Order not found' });
      return res.status(400).json({ message: o.status === 'cancelled' ? 'This order is already cancelled.' : 'This order has already been shipped or closed, so it can no longer be cancelled. Please contact support.' });
    }
    if (order.coupon) await Coupon.updateOne({ code: order.coupon, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }); // the coupon can be used again
    for (const it of order.items) {
      const p = it.product && await Product.findById(it.product).select('isBundle bundleItems');
      if (p) await changeStock(p, it.qty);
    }
    res.json(order);
  } catch (e) { next(e); }
});

// Admin: cancel a parcel that has not been picked up yet.
router.post('/:id/cancel-shipment', protect, adminOnly, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.courier !== 'instaworld' || !order.trackingNumber) return res.status(404).json({ message: 'No Insta World parcel on this order' });
    try { await iw.cancelShipment(order.trackingNumber); } catch (e) { return iwFail(res, e); }

    order.trackingEvents.push({ status: 'CANCELLED', message: `Shipment ${order.trackingNumber} cancelled`, ref: 'local:cancelled' });
    order.courierStatus = '';
    order.trackingNumber = '';
    order.courier = '';
    order.carrier = '';
    order.bookingAttempts = (order.bookingAttempts || 0) + 1; // so a new booking is not mistaken for the old one
    if (order.status === 'shipped') order.status = 'confirmed';
    await order.save();
    res.json(await withUser(order._id));
  } catch (e) { next(e); }
});

// Admin saves the courier's tracking number. The order is then marked as shipped.
router.put('/:id/tracking', protect, adminOnly, async (req, res, next) => {
  try {
    const courier = req.body.courier || 'instaworld';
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
