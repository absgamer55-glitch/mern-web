const router = require('express').Router();
const Content = require('../models/Content');
const { protect, adminOnly } = require('../middleware/auth');
const v = require('../validate');

async function clean(b, id) {
  const d = {
    type: b.type === 'page' ? 'page' : 'faq',
    title: String(b.title || '').trim(), body: String(b.body || '').trim(),
    order: Number.parseInt(b.order, 10) || 0, published: b.published !== false, slug: '',
  };
  if (!d.title || !d.body) v.fail('Fill in both the title and the text');
  if (d.type === 'page') {
    d.slug = String(b.slug || d.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
    if (!d.slug) v.fail('Enter a page address in English letters');
    if (await Content.exists({ type: 'page', slug: d.slug, _id: { $ne: id } })) v.fail('Another page already uses that address');
  }
  return d;
}
const run = (fn) => (req, res, next) => fn(req, res).catch(next);
const list = (q) => Content.find(q).sort({ order: 1, createdAt: 1 }).lean();

router.get('/', run(async (req, res) => res.json(await list({ published: true }))));
router.get('/all', protect, adminOnly, run(async (req, res) => res.json(await list({}))));
router.post('/', protect, adminOnly, run(async (req, res) => res.status(201).json(await Content.create(await clean(req.body)))));
router.put('/:id', protect, adminOnly, run(async (req, res) => res.json(await Content.findByIdAndUpdate(req.params.id, await clean(req.body, req.params.id), { new: true, runValidators: true }))));
router.delete('/:id', protect, adminOnly, run(async (req, res) => { await Content.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));
module.exports = router;
