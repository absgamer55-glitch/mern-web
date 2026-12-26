const router = require('express').Router();
const sharp = require('sharp');
const { cached } = require('../cache');
const { withStock } = require('../stock');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Banner = require('../models/Banner');
const { protect, adminOnly } = require('../middleware/auth');
const v = require('../validate');
const limit = require('../rateLimit');

router.param('id', v.idParam);
router.param('bid', v.idParam);
router.param('reviewId', v.idParam);

// Checks and cleans what the admin sends for a fragrance. Only known fields are kept, so rating numbers
// and anything unexpected can never be written. A previous price is only kept when it is really higher.
const FAMILIES = ['Woody', 'Floral', 'Citrus', 'Amber', 'Fresh'];
const cleanProduct = (b, { create = false } = {}) => {
  if (!b || typeof b !== 'object' || Array.isArray(b)) v.fail('Fragrance details are missing');
  const d = {};
  const has = (k) => b[k] !== undefined;
  if (create || has('name')) d.name = v.line(b.name, 'Name', { required: true, max: 120 });
  if (has('family')) d.family = v.oneOf(b.family, FAMILIES, 'Family');
  if (has('description')) d.description = v.text(b.description, 'Description', { max: 3000 });
  ['top', 'heart', 'base'].forEach((k) => { if (has(k)) d[k] = v.line(b[k], `${k[0].toUpperCase()}${k.slice(1)} notes`, { max: 200 }); });
  if (create || has('price')) d.price = v.num(b.price, 'Price', { min: 0, max: 10000000 });
  if (has('oldPrice')) { const o = v.num(b.oldPrice || 0, 'Old price', { min: 0, max: 10000000 }); d.oldPrice = o > Number(b.price) ? o : 0; }
  if (has('size')) d.size = v.num(b.size, 'Size (ml)', { min: 1, max: 5000 });
  if (has('costPrice')) d.costPrice = v.int(b.costPrice, 'Cost price', { min: 0, max: 10000000, fallback: 0 });
  if (has('concentration')) d.concentration = v.line(b.concentration || '', 'Concentration', { max: 20 });
  if (has('longevity')) d.longevity = v.line(b.longevity || '', 'Lasting', { max: 30 });
  if (has('sku')) d.sku = v.line(b.sku || '', 'SKU', { max: 40 });
  if (has('weight')) d.weight = v.num(b.weight, 'Weight (g)', { min: 1, max: 50000 });
  if (has('stock')) d.stock = v.int(b.stock, 'Stock', { min: 0, max: 1000000 });
  if (has('color')) { if (typeof b.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(b.color)) v.fail('Colour must look like #B8791F'); d.color = b.color; }
  if (has('deliveryFee')) d.deliveryFee = b.deliveryFee === '' || b.deliveryFee === null ? null : v.int(b.deliveryFee, 'Delivery fee', { min: 0, max: 100000 });
  if (has('featured')) d.featured = b.featured === true;
  if (has('image')) d.image = v.line(b.image, 'Image', { max: 3000000 });
  if (has('images')) {
    if (!Array.isArray(b.images) || b.images.length > 4) v.fail('Up to 4 photos per fragrance');
    d.images = b.images.map((u) => {
      if (typeof u !== 'string' || u.length > 3000000) v.fail('A photo is not valid or is too large');
      if (!/^https?:\/\//i.test(u) && !/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u)) v.fail('Photos must be a link starting with https:// or an uploaded image');
      return u;
    });
  }
  return d;
};

// Bundle packs: the admin picks 2 to 6 single perfumes; their names are saved with the pack.
async function withBundle(b, d) {
  if (b.isBundle === undefined && b.bundleItems === undefined) return d;
  d.isBundle = b.isBundle === true;
  if (!d.isBundle) { d.bundleItems = []; return d; }
  const ids = Array.isArray(b.bundleItems) ? [...new Set(b.bundleItems.map((x) => String(x?.product || x)))] : [];
  if (ids.length < 2 || ids.length > 6) v.fail('Pick 2 to 6 perfumes for a bundle pack');
  if (!ids.every((i) => mongoose.isValidObjectId(i))) v.fail('A perfume in the bundle is not valid');
  const found = await Product.find({ _id: { $in: ids }, isBundle: { $ne: true } }).select('name');
  if (found.length !== ids.length) v.fail('A perfume in the bundle no longer exists');
  d.bundleItems = ids.map((i) => ({ product: i, name: found.find((f) => String(f._id) === i).name }));
  return d;
}

const PHOTO = (id, n, at, w) => `/products/${id}/image/${n}?w=${w}&v=${new Date(at || 0).getTime()}`;

// Light list: no Base64 leaves the database, only the first photo's address.
async function lightList(filter, admin) {
  const rows = await Product.aggregate([
    { $match: filter },
    { $sort: { createdAt: -1 } },
    { $addFields: { first: { $ifNull: [{ $arrayElemAt: ['$images', 0] }, { $ifNull: ['$image', ''] }] } } },
    { $addFields: { head: { $substrCP: ['$first', 0, 4] } } },
    { $addFields: { link: { $cond: [{ $eq: ['$head', 'http'] }, '$first', ''] } } },
    { $project: { first: 0, image: 0, images: 0, __v: 0, ...(admin ? {} : { costPrice: 0 }) } },
  ]);
  return rows.map(({ head, link, ...p }) => ({ ...p, images: head ? [link || PHOTO(p._id, 0, p.updatedAt, 600)] : [] }));
}

router.get('/admin/all', protect, adminOnly, async (req, res, next) => {
  try { res.json(await withStock(await lightList({}, true))); } catch (e) { next(e); }
});
router.get('/admin/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id).lean();
    if (!p) return res.status(404).json({ message: 'Fragrance not found' });
    res.json(await withStock(p));
  } catch (e) { next(e); }
});

router.get('/', cached, async (req, res, next) => {
  try {
    const { family, q } = req.query;
    const filter = {};
    if (family) filter.family = String(family);
    if (q) filter.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    res.json(await withStock(await lightList(filter)));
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
router.get('/banners', cached, async (req, res, next) => {
  try {
    const now = new Date();
    res.json(await Banner.find({ active: true, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] }).select('-image -__v').sort({ sort: 1, createdAt: -1 }).lean());
  } catch (e) { next(e); }
});

router.get('/banners/all', protect, adminOnly, async (req, res, next) => {
  try { res.json(await Banner.find().select('-image').sort({ placement: 1, sort: 1, createdAt: -1 })); } catch (e) { next(e); }
});

router.get('/banners/:bid/image', async (req, res, next) => {
  try {
    const b = await Banner.findById(req.params.bid).select('image').lean();
    await sendPhoto(req, res, b?.image);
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
    const p = await Product.findById(req.params.id).select('-costPrice -__v').lean();
    if (!p) return res.status(404).json({ message: 'Fragrance not found' });
    const list = p.images?.length ? p.images : p.image ? [p.image] : [];
    p.images = list.map((u, n) => (/^https?:/i.test(u) ? u : PHOTO(p._id, n, p.updatedAt, 1000)));
    p.image = '';
    res.json(await withStock(p));
  } catch (e) { next(e); }
});

// Data URL -> picture. With ?w= it is resized and sent as WebP.
const resized = new Map();
async function sendPhoto(req, res, src) {
  if (!src) return res.status(404).end();
  if (/^https?:\/\//i.test(src)) return res.redirect(302, src);
  const m = src.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!m) return res.status(404).end();
  let type = m[1];
  let body;
  const w = Math.min(1600, parseInt(req.query.w, 10) || 0);
  if (w > 0) {
    const key = req.originalUrl;
    body = req.query.v && resized.get(key);
    if (!body) {
      body = await sharp(Buffer.from(m[2], 'base64')).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
      if (resized.size >= 200) resized.delete(resized.keys().next().value);
      if (req.query.v) resized.set(key, body);
    }
    type = 'image/webp';
  } else body = Buffer.from(m[2], 'base64');
  res.set('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
  return res.type(type).send(body);
}

router.get('/:id/image/:n', async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id).select('image images').lean();
    const list = p?.images?.length ? p.images : p?.image ? [p.image] : [];
    await sendPhoto(req, res, list[parseInt(req.params.n, 10) || 0]);
  } catch (e) { next(e); }
});

router.post('/', protect, adminOnly, async (req, res, next) => {
  try { res.status(201).json(await Product.create(await withBundle(req.body, cleanProduct(req.body, { create: true })))); } catch (e) { next(e); }
});

router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, await withBundle(req.body, cleanProduct(req.body)), { new: true, runValidators: true });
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
    const reviews = await Review.find({ product: req.params.id }).sort({ createdAt: -1 }).limit(200).lean();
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
router.post('/:id/reviews', protect, limit.review, async (req, res, next) => {
  try {
    const rating = v.int(req.body.rating, 'Rating', { min: 1, max: 5 });
    const comment = v.text(req.body.comment, 'Review', { max: 1000 });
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
