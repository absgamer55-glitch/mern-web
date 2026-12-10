const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Banner = require('../models/Banner');
const { protect, adminOnly } = require('../middleware/auth');

// Keep rating numbers out of admin edits, and only keep a previous price that is really higher.
const cleanProduct = (b) => {
  const d = { ...b };
  ['_id', '__v', 'createdAt', 'updatedAt', 'ratingAvg', 'ratingCount'].forEach((k) => delete d[k]);
  if ('oldPrice' in d) { const o = Number(d.oldPrice) || 0; d.oldPrice = o > Number(d.price) ? o : 0; }
  return d;
};

router.get('/', async (req, res, next) => {
  try {
    const { family, q } = req.query;
    const filter = {};
    if (family) filter.family = family;
    if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    res.json(await Product.find(filter).select({ images: { $slice: 1 } }).sort({ createdAt: -1 }));
  } catch (e) { next(e); }
});

// ---------- Banners and offers (Admin > Banners) ----------
const dataUrlOrLink = (v) => typeof v === 'string' && (v === '' || /^data:image\/[a-z0-9.+-]+;base64,/i.test(v) || /^https?:\/\//i.test(v));

function cleanBanner(b) {
  const d = {
    placement: ['strip', 'hero', 'tile'].includes(b.placement) ? b.placement : 'tile',
    title: String(b.title || '').trim(),
    subtitle: String(b.subtitle || '').trim(),
    eyebrow: String(b.eyebrow || '').trim(),
    cta: String(b.cta || '').trim(),
    link: String(b.link || '').trim(),
    tone: ['cream', 'plum', 'dark', 'gold'].includes(b.tone) ? b.tone : 'plum',
    sort: Number(b.sort) || 0,
    active: b.active !== false,
    endsAt: b.endsAt ? new Date(b.endsAt) : null,
  };
  if (!d.title) throw Object.assign(new Error('Add a title for the banner'), { status: 400 });
  if (d.link && !/^(\/|https?:\/\/)/i.test(d.link)) throw Object.assign(new Error('The link must start with / (a page on your site) or https://'), { status: 400 });
  if (d.endsAt && Number.isNaN(d.endsAt.getTime())) throw Object.assign(new Error('The end date is not valid'), { status: 400 });
  if (b.image !== undefined) {
    if (!dataUrlOrLink(b.image)) throw Object.assign(new Error('The banner image must be an uploaded photo or an https link'), { status: 400 });
    d.image = b.image;
    d.hasImage = !!b.image;
  }
  return d;
}

// What visitors see: active banners that have not ended. Images are loaded separately.
router.get('/banners', async (req, res, next) => {
  try {
    const now = new Date();
    res.json(await Banner.find({ active: true, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] }).select('-image').sort({ sort: 1, createdAt: -1 }));
  } catch (e) { next(e); }
});

router.get('/banners/all', protect, adminOnly, async (req, res, next) => {
  try { res.json(await Banner.find().select('-image').sort({ placement: 1, sort: 1, createdAt: -1 })); } catch (e) { next(e); }
});

router.get('/banners/:bid/image', async (req, res, next) => {
  try {
    const b = await Banner.findById(req.params.bid).select('image');
    if (!b?.image) return res.status(404).end();
    if (/^https?:\/\//i.test(b.image)) return res.redirect(302, b.image);
    const m = b.image.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
    if (!m) return res.status(404).end();
    res.set('Cache-Control', 'public, max-age=3600');
    res.type(m[1]).send(Buffer.from(m[2], 'base64'));
  } catch (e) { next(e); }
});

router.post('/banners', protect, adminOnly, async (req, res, next) => {
  try { res.status(201).json(await Banner.create(cleanBanner(req.body))); } catch (e) { next(e.status ? Object.assign(e) : e); }
});

router.put('/banners/:bid', protect, adminOnly, async (req, res, next) => {
  try {
    const b = await Banner.findByIdAndUpdate(req.params.bid, cleanBanner(req.body), { new: true, runValidators: true }).select('-image');
    if (!b) return res.status(404).json({ message: 'Banner not found' });
    res.json(b);
  } catch (e) { next(e); }
});

router.delete('/banners/:bid', protect, adminOnly, async (req, res, next) => {
  try { await Banner.findByIdAndDelete(req.params.bid); res.json({ ok: true }); } catch (e) { next(e); }
});

// Latest good reviews, for the home page.
router.get('/reviews/latest', async (req, res, next) => {
  try {
    const rows = await Review.find({ rating: { $gte: 4 }, comment: { $ne: '' } }).sort({ createdAt: -1 }).limit(6).populate('product', 'name');
    res.json(rows.filter((r) => r.product).map((r) => ({
      _id: r._id, name: r.name, rating: r.rating, comment: r.comment, verified: r.verified, createdAt: r.createdAt,
      product: { _id: r.product._id, name: r.product.name },
    })));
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
  try { res.status(201).json(await Product.create(cleanProduct(req.body))); } catch (e) { next(e); }
});

router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, cleanProduct(req.body), { new: true, runValidators: true });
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
    const fields = { rating, comment, verified, name: shortName(req.user.name) };
    const where = { product: product._id, user: req.user._id };

    let review = await Review.findOne(where);
    if (review) {
      Object.assign(review, fields);
      await review.save();
    } else {
      try {
        review = await Review.create({ ...where, ...fields });
      } catch (e) {
        if (e.code !== 11000) throw e; // two taps at once: the first one won, so update it
        review = await Review.findOne(where);
        Object.assign(review, fields);
        await review.save();
      }
    }
    await refreshRating(product._id);
    res.json(review);
  } catch (e) { console.error('Review error:', e); next(e); }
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
