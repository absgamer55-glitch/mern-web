const router = require('express').Router();
const Coupon = require('../models/Coupon');
const { protect, adminOnly } = require('../middleware/auth');
const v = require('../validate');
const limit = require('../rateLimit');

const normCode = (c) => v.line(c, 'Coupon code', { required: true, min: 3, max: 30 }).toUpperCase().replace(/\s+/g, '');

// Customer: check a code against the cart. The order is checked again when it is placed.
router.post('/validate', protect, limit.coupon, async (req, res, next) => {
  try {
    const code = normCode(req.body.code);
    const subtotal = v.int(req.body.subtotal, 'Subtotal', { min: 0, max: 100000000 });
    const coupon = await Coupon.findOne({ code });
    if (!coupon) return res.status(404).json({ message: 'That coupon code is not valid' });
    const r = coupon.evaluate(subtotal);
    if (!r.ok) return res.status(400).json({ message: r.message });
    res.json({ code: coupon.code, discount: r.discount, freeShipping: r.freeShipping });
  } catch (e) { next(e); }
});

// Admin
function cleanCoupon(b, { create = false } = {}) {
  const d = {};
  const has = (k) => create || b[k] !== undefined;
  if (create) d.code = normCode(b.code);
  if (has('type')) d.type = v.oneOf(b.type, ['percent', 'fixed', 'freeship'], 'Type');
  if (has('value')) d.value = v.int(b.value, 'Value', { min: 0, max: 10000000, fallback: 0 });
  if ((d.type || b.type) === 'percent' && (d.value < 1 || d.value > 100)) v.fail('A percent coupon needs a value from 1 to 100');
  if ((d.type || b.type) === 'fixed' && !(d.value > 0)) v.fail('A fixed coupon needs an amount above 0');
  if (has('minOrder')) d.minOrder = v.int(b.minOrder, 'Minimum order', { min: 0, max: 100000000, fallback: 0 });
  if (has('usageLimit')) d.usageLimit = v.int(b.usageLimit, 'Usage limit', { min: 0, max: 10000000, fallback: 0 });
  if (has('expiresAt')) {
    d.expiresAt = b.expiresAt ? new Date(b.expiresAt) : null;
    if (d.expiresAt && Number.isNaN(d.expiresAt.getTime())) v.fail('Expiry date is not valid');
  }
  if (b.active !== undefined) d.active = b.active === true;
  return d;
}

router.get('/', protect, adminOnly, async (req, res, next) => {
  try { res.json(await Coupon.find().sort({ createdAt: -1 }).lean()); } catch (e) { next(e); }
});
router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    const d = cleanCoupon(req.body, { create: true });
    if (await Coupon.findOne({ code: d.code })) return res.status(409).json({ message: 'That code already exists' });
    res.status(201).json(await Coupon.create(d));
  } catch (e) { next(e); }
});
router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const c = await Coupon.findByIdAndUpdate(v.objectId(req.params.id, 'Coupon'), cleanCoupon(req.body), { new: true });
    if (!c) return res.status(404).json({ message: 'Coupon not found' });
    res.json(c);
  } catch (e) { next(e); }
});
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try { await Coupon.findByIdAndDelete(v.objectId(req.params.id, 'Coupon')); res.json({ ok: true }); } catch (e) { next(e); }
});

module.exports = router;
