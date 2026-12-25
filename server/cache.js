// 5-minute in-memory cache for public lists. Cleared after any successful change.
const TTL = 5 * 60 * 1000;
const store = new Map();
let gen = 0;

exports.cached = (req, res, next) => {
  res.vary('Authorization');
  // Signed-in users (including the admin) keep getting no-store, so their browser never shows old data.
  if (!req.headers.authorization) res.set('Cache-Control', 'public, max-age=300');
  const hit = store.get(req.originalUrl);
  if (hit && hit.until > Date.now()) return res.type('json').send(hit.body);
  const json = res.json.bind(res);
  const started = gen;
  res.json = (data) => {
    if (res.statusCode === 200 && started === gen) {
      if (store.size >= 100) store.clear();
      store.set(req.originalUrl, { body: JSON.stringify(data), until: Date.now() + TTL });
    } else if (res.statusCode >= 400) res.set('Cache-Control', 'no-store');
    return json(data);
  };
  next();
};

exports.clearOnChange = (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) res.on('finish', () => { if (res.statusCode < 400) { gen += 1; store.clear(); } });
  next();
};
