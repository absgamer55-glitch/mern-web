const router = require('express').Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');
const v = require('../validate');
const { withStock } = require('../stock');

router.use(protect);
router.param('product', v.idParam);

// The cart as the website needs it: product details + quantity.
async function view(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: { name: 1, price: 1, oldPrice: 1, color: 1, size: 1, stock: 1, isBundle: 1, bundleItems: 1, deliveryFee: 1, image: 1, updatedAt: 1, images: { $slice: 1 } },
  });
  if (!cart) return { items: [] };

  const live = cart.items.filter((i) => i.product); // products deleted since are dropped
  if (live.length !== cart.items.length) {
    cart.items = live.map((i) => ({ product: i.product._id, qty: i.qty }));
    await cart.save();
  }
  await withStock(live.map((i) => i.product));
  return {
    items: live.map((i) => ({
      _id: String(i.product._id),
      name: i.product.name,
      price: i.product.price,
      deliveryFee: i.product.deliveryFee ?? null,
      oldPrice: i.product.oldPrice || 0,
      color: i.product.color,
      size: i.product.size,
      stock: i.product.stock,
      image: ((u) => (!u || /^https?:/i.test(u) ? u : `/products/${i.product._id}/image/0?w=300&v=${new Date(i.product.updatedAt || 0).getTime()}`))(i.product.images?.[0] || i.product.image || ''),
      qty: i.qty,
    })),
  };
}

router.get('/', async (req, res, next) => {
  try { res.json(await view(req.user._id)); } catch (e) { next(e); }
});

router.post('/items', async (req, res, next) => {
  try {
    const p = await Product.findById(v.objectId(req.body.product, 'Fragrance')).select('stock isBundle bundleItems');
    await withStock(p);
    if (!p) return res.status(404).json({ message: 'Fragrance not found' });
    if (p.stock < 1) return res.status(400).json({ message: 'This fragrance is sold out' });
    const add = v.int(req.body.qty, 'Quantity', { min: 1, max: 50, fallback: 1 });

    const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
    const line = cart.items.find((i) => String(i.product) === String(p._id));
    if (line) line.qty = Math.min(line.qty + add, p.stock);
    else cart.items.push({ product: p._id, qty: Math.min(add, p.stock) });
    await cart.save();
    res.json(await view(req.user._id));
  } catch (e) { next(e); }
});

router.put('/items/:product', async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.product).select('stock isBundle bundleItems');
    await withStock(p);
    const cart = await Cart.findOne({ user: req.user._id });
    const line = cart?.items.find((i) => String(i.product) === String(req.params.product));
    if (!p || !line) return res.status(404).json({ message: 'That item is not in your cart' });
    line.qty = Math.min(v.int(req.body.qty, 'Quantity', { min: 1, max: 50, fallback: 1 }), Math.max(p.stock, 1));
    await cart.save();
    res.json(await view(req.user._id));
  } catch (e) { next(e); }
});

router.delete('/items/:product', async (req, res, next) => {
  try {
    await Cart.updateOne({ user: req.user._id }, { $pull: { items: { product: req.params.product } } });
    res.json(await view(req.user._id));
  } catch (e) { next(e); }
});

router.delete('/', async (req, res, next) => {
  try { await Cart.deleteOne({ user: req.user._id }); res.json({ items: [] }); } catch (e) { next(e); }
});

module.exports = router;
