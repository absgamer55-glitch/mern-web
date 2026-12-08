const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const { family, q } = req.query;
    const filter = {};
    if (family) filter.family = family;
    if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    res.json(await Product.find(filter).select({ images: { $slice: 1 } }).sort({ createdAt: -1 }));
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Fragrance not found' });
    res.json(p);
  } catch (e) { next(e); }
});

// A product photo as a normal image address (for Google, link previews and product data).
router.get('/:id/image/:n', async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id).select('image images');
    const list = p?.images?.length ? p.images : p?.image ? [p.image] : [];
    const src = list[parseInt(req.params.n, 10) || 0];
    if (!src) return res.status(404).end();
    if (/^https?:\/\//i.test(src)) return res.redirect(302, src);
    const m = src.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
    if (!m) return res.status(404).end();
    res.set('Cache-Control', 'public, max-age=86400');
    res.type(m[1]).send(Buffer.from(m[2], 'base64'));
  } catch (e) { next(e); }
});

router.post('/', protect, adminOnly, async (req, res, next) => {
  try { res.status(201).json(await Product.create(req.body)); } catch (e) { next(e); }
});

router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ message: 'Fragrance not found' });
    res.json(p);
  } catch (e) { next(e); }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ---------- Reviews ----------
const shortName = (full = '') => {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0] || 'Customer';
};

async function refreshRating(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0,
    ratingCount: agg ? agg.count : 0,
  });
}

router.get('/:id/reviews', async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.id }).sort({ createdAt: -1 }).limit(200);
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    reviews.forEach((r) => { counts[r.rating] += 1; sum += r.rating; });
    res.json({
      reviews,
      counts,
      count: reviews.length,
      avg: reviews.length ? Math.round((sum / reviews.length) * 10) / 10 : 0,
    });
  } catch (e) { next(e); }
});

// Signed-in customers can leave one review per fragrance (sending again updates it).
router.post('/:id/reviews', protect, async (req, res, next) => {
  try {
    const rating = parseInt(req.body.rating, 10);
    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Choose a rating from 1 to 5 stars' });
    const comment = String(req.body.comment || '').trim().slice(0, 1000);
    const product = await Product.findById(req.params.id).select('_id');
    if (!product) return res.status(404).json({ message: 'Fragrance not found' });

    const verified = !!(await Order.exists({ user: req.user._id, 'items.product': product._id, status: { $ne: 'cancelled' } }));
    const review = await Review.findOneAndUpdate(
      { product: product._id, user: req.user._id },
      { rating, comment, verified, name: shortName(req.user.name) },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    await refreshRating(product._id);
    res.status(201).json(review);
  } catch (e) { next(e); }
});

// A customer can delete their own review; an admin can delete any.
router.delete('/:id/reviews/:reviewId', protect, async (req, res, next) => {
  try {
    const review = await Review.findOne({ _id: req.params.reviewId, product: req.params.id });
    if (!review) return res.status(404).json({ message: 'Review not found' });
    if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id))
      return res.status(403).json({ message: 'You can only delete your own review' });
    await review.deleteOne();
    await refreshRating(req.params.id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
