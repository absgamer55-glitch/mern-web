// /sitemap.xml: the home page, the shop and one entry per perfume (read from your backend).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  const api = String(env.VITE_API_URL || env.API_URL || '').replace(/\/+$/, '');

  let products = [];
  if (api) {
    try {
      const res = await fetch(`${api}/products`, { signal: AbortSignal.timeout(25000) });
      if (res.ok) products = await res.json();
    } catch { /* the backend may be asleep; the sitemap still lists the main pages */ }
  }

  const urls = [
    { loc: `${origin}/`, priority: '1.0' },
    { loc: `${origin}/shop`, priority: '0.9' },
    { loc: `${origin}/faq`, priority: '0.4' },
    { loc: `${origin}/returns`, priority: '0.3' },
    { loc: `${origin}/privacy`, priority: '0.3' },
    ...products.map((p) => ({
      loc: `${origin}/product/${p._id}`,
      lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString().slice(0, 10) : '',
      priority: '0.8',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
