const Product = require('./models/Product');

// A bundle pack has no stock of its own. It is made of the perfumes inside it,
// so one pack uses one bottle of each of them.
const partIds = (p) => (p.bundleItems || []).map((b) => String(b.product));

// Give bundle packs their real available stock: the least of the perfumes inside.
// Works on one product or a list, and returns what it was given. Never saved to the database.
async function withStock(input) {
  const list = (Array.isArray(input) ? input : [input]).filter((p) => p && p.isBundle);
  if (!list.length) return input;
  const parts = await Product.find({ _id: { $in: [...new Set(list.flatMap(partIds))] } }).select('stock');
  const stock = new Map(parts.map((x) => [String(x._id), x.stock]));
  for (const p of list) {
    const ids = partIds(p);
    p.stock = ids.length ? Math.min(...ids.map((i) => stock.get(i) ?? 0)) : 0;
  }
  return input;
}

// Take stock out (negative qty) or put it back (positive qty).
// For a bundle pack it moves the stock of every perfume inside.
async function changeStock(p, qty) {
  await Product.updateMany({ _id: { $in: p.isBundle ? partIds(p) : [p._id] } }, { $inc: { stock: qty } });
}

module.exports = { withStock, changeStock, partIds };
