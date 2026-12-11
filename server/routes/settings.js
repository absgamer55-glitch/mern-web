const router = require('express').Router();
const Setting = require('../models/Setting');
const { protect, adminOnly } = require('../middleware/auth');
const v = require('../validate');
const limit = require('../rateLimit');

const shape = (s) => ({ freeDelivery: !!s.freeDelivery, deliveryFee: s.deliveryFee, fee: Setting.feeOf(s) });

// Anyone: the cart needs this to show the delivery line. `fee` is what is charged now (0 when free).
router.get('/public', async (req, res, next) => {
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
    await s.save();
    res.json(shape(s));
  } catch (e) { next(e); }
});

module.exports = router;
