const router = require('express').Router();
const Setting = require('../models/Setting');
const { protect, adminOnly } = require('../middleware/auth');
const { cached } = require('../cache');
const v = require('../validate');
const limit = require('../rateLimit');

const shape = (s) => ({ freeDelivery: !!s.freeDelivery, deliveryFee: s.deliveryFee, freeOver: s.freeOver || 0, whatsapp: s.whatsapp || '', fee: Setting.feeOf(s) });

// Anyone: the cart needs this to show the delivery line. `fee` is what is charged now (0 when free).
router.get('/public', cached, async (req, res, next) => {
  try { res.json(shape(await Setting.store())); } catch (e) { next(e); }
});

// Admin: change the delivery charge or make delivery free.
router.put('/', protect, adminOnly, limit.accountChange, async (req, res, next) => {
  try {
    const s = await Setting.store();
    if (req.body.freeDelivery !== undefined) {
      if (typeof req.body.freeDelivery !== 'boolean') v.fail('Free delivery must be on or off');
      s.freeDelivery = req.body.freeDelivery;
    }
    if (req.body.deliveryFee !== undefined) s.deliveryFee = v.int(req.body.deliveryFee, 'Delivery charge', { min: 0, max: 100000 });
    if (req.body.freeOver !== undefined) s.freeOver = v.int(req.body.freeOver, 'Free delivery amount', { min: 0, max: 10000000 });
    if (req.body.whatsapp !== undefined) {
      let n = String(req.body.whatsapp).replace(/\D/g, '');
      if (n.length === 11 && n.startsWith('0')) n = `92${n.slice(1)}`; // 0300... -> 92300...
      if (n && (n.length < 10 || n.length > 15)) v.fail('Enter the WhatsApp number with country code, like 923001234567');
      s.whatsapp = n;
    }
    await s.save();
    res.json(shape(s));
  } catch (e) { next(e); }
});

module.exports = router;
