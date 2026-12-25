// Admin dashboard numbers. Everything is worked out from real orders, products and expenses; nothing is made up.
const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Expense = require('../models/Expense');
const { protect, adminOnly } = require('../middleware/auth');
const v = require('../validate');

router.use(protect, adminOnly);

const day = (d) => new Date(d).toISOString().slice(0, 10);
const parseDate = (s, endOfDay) => {
  if (!s) return null;
  const d = new Date(`${s}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  return Number.isNaN(d.getTime()) ? null : d;
};
const range = (q) => {
  const from = parseDate(q.from, false);
  const to = parseDate(q.to, true);
  return { from, to, filter: { ...(from || to ? { $gte: from || new Date(0), $lte: to || new Date() } : {}) } };
};

router.get('/stats', async (req, res, next) => {
  try {
    const { filter } = range(req.query);
    const when = Object.keys(filter).length ? { createdAt: filter } : {};
    const [orders, expenses, lowStock] = await Promise.all([
      Order.find(when).populate('user', 'name').sort({ createdAt: -1 }).lean(),
      Expense.find(Object.keys(filter).length ? { date: filter } : {}).lean(),
      Product.find({ isBundle: { $ne: true }, stock: { $lte: 5 } }).select('name stock').sort({ stock: 1 }).limit(10).lean(),
    ]);

    const count = { pending: 0, confirmed: 0, packed: 0, shipped: 0, delivered: 0, cancelled: 0, returned: 0 };
    let revenue = 0, cogs = 0, openValue = 0, missingCost = 0;
    const perDay = new Map();
    const sold = new Map();
    for (const o of orders) {
      count[o.status] = (count[o.status] || 0) + 1;
      if (o.status === 'delivered') {
        revenue += o.total;
        for (const i of o.items) { cogs += (i.cost || 0) * i.qty; if (i.cost == null) missingCost += 1; }
        const k = day(o.createdAt);
        const d = perDay.get(k) || { date: k, revenue: 0, orders: 0 };
        d.revenue += o.total; d.orders += 1; perDay.set(k, d);
      }
      if (['pending', 'confirmed', 'packed', 'shipped'].includes(o.status)) openValue += o.total;
      if (!['cancelled', 'returned'].includes(o.status)) {
        for (const i of o.items) {
          const s = sold.get(i.name) || { name: i.name, qty: 0, revenue: 0 };
          s.qty += i.qty; s.revenue += i.price * i.qty; sold.set(i.name, s);
        }
      }
    }
    const spent = { packaging: 0, shipping: 0, advertising: 0, other: 0 };
    for (const e of expenses) spent[e.category] += e.amount;
    const expenseTotal = Object.values(spent).reduce((a, b) => a + b, 0);
    const delivered = count.delivered;

    res.json({
      totalOrders: orders.length,
      count,
      revenue,
      openValue,
      averageOrder: delivered ? Math.round(revenue / delivered) : 0,
      cogs,
      missingCost, // delivered items with no cost price saved: profit is overstated for them
      grossProfit: revenue - cogs,
      expenses: spent,
      expenseTotal,
      netProfit: revenue - cogs - expenseTotal,
      series: [...perDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
      bestSellers: [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      lowStock,
      recent: orders.slice(0, 8).map((o) => ({ _id: o._id, name: o.user?.name || o.shipping?.name, total: o.total, status: o.status, createdAt: o.createdAt })),
    });
  } catch (e) { next(e); }
});

router.get('/expenses', async (req, res, next) => {
  try {
    const { filter } = range(req.query);
    res.json(await Expense.find(Object.keys(filter).length ? { date: filter } : {}).sort({ date: -1 }).limit(200).lean());
  } catch (e) { next(e); }
});
router.post('/expenses', async (req, res, next) => {
  try {
    const date = parseDate(req.body.date, false) || new Date();
    res.status(201).json(await Expense.create({
      date,
      category: v.oneOf(req.body.category, ['packaging', 'shipping', 'advertising', 'other'], 'Category'),
      amount: v.int(req.body.amount, 'Amount', { min: 1, max: 100000000 }),
      note: v.line(req.body.note || '', 'Note', { max: 200 }),
    }));
  } catch (e) { next(e); }
});
router.delete('/expenses/:id', async (req, res, next) => {
  try { await Expense.findByIdAndDelete(v.objectId(req.params.id, 'Expense')); res.json({ ok: true }); } catch (e) { next(e); }
});

module.exports = router;
