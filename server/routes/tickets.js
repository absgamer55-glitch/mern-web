const router = require('express').Router();
const Ticket = require('../models/Ticket');
const Order = require('../models/Order');
const { protect, adminOnly } = require('../middleware/auth');
const v = require('../validate');
const limit = require('../rateLimit');

const CATEGORIES = ['Delivery', 'Damaged item', 'Wrong item', 'Refund', 'Other'];
router.param('id', v.idParam);

const load = (q) => q.populate('user', 'name email').populate('order', 'items total status createdAt');

// Customer opens a ticket, optionally about one of their own orders.
router.post('/', protect, limit.ticket, async (req, res, next) => {
  try {
    const subject = v.line(req.body.subject, 'Subject', { required: true, min: 3, max: 120 });
    const message = v.text(req.body.message, 'Message', { required: true, min: 5, max: 2000 });
    const category = req.body.category ? v.oneOf(req.body.category, CATEGORIES, 'Category') : 'Other';
    const order = req.body.order ? v.objectId(req.body.order, 'Order') : '';
    let orderId = null;
    if (order) {
      const o = await Order.findOne({ _id: order, user: req.user._id });
      if (!o) return res.status(400).json({ message: 'That order is not on your account' });
      orderId = o._id;
    }
    const t = await Ticket.create({
      user: req.user._id, order: orderId, category, subject,
      messages: [{ from: 'customer', text: message }],
    });
    res.status(201).json(await load(Ticket.findById(t._id)));
  } catch (e) { next(e); }
});

router.get('/mine', protect, async (req, res, next) => {
  try { res.json(await load(Ticket.find({ user: req.user._id }).sort({ updatedAt: -1 }).lean())); } catch (e) { next(e); }
});

router.get('/', protect, adminOnly, async (req, res, next) => {
  try { res.json(await load(Ticket.find().sort({ updatedAt: -1 }).lean())); } catch (e) { next(e); }
});

router.post('/:id/reply', protect, limit.ticket, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const t = await Ticket.findById(req.params.id);
    if (!t || (!isAdmin && String(t.user) !== String(req.user._id))) return res.status(404).json({ message: 'Ticket not found' });
    if (t.status === 'closed') return res.status(400).json({ message: 'This ticket is closed' });
    const text = v.text(req.body.text, 'Message', { required: true, max: 2000 });
    t.messages.push({ from: isAdmin ? 'admin' : 'customer', text });
    t.status = isAdmin ? 'answered' : 'open';
    await t.save();
    res.json(await load(Ticket.findById(t._id)));
  } catch (e) { next(e); }
});

// Admin can set any status. A customer can only close their own ticket.
router.put('/:id/status', protect, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const status = v.oneOf(req.body.status, ['open', 'answered', 'closed'], 'Status');
    const t = await Ticket.findById(req.params.id);
    if (!t || (!isAdmin && String(t.user) !== String(req.user._id))) return res.status(404).json({ message: 'Ticket not found' });
    if (!isAdmin && status !== 'closed') return res.status(403).json({ message: 'You can only close your ticket' });
    t.status = status;
    await t.save();
    res.json(await load(Ticket.findById(t._id)));
  } catch (e) { next(e); }
});

module.exports = router;
