// /merchant.xml: product feed for Google Merchant Center, built from the live shop.
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  const api = String(env.VITE_API_URL || env.API_URL || '').replace(/\/+$/, '');
  let products;
  try {
    const res = await fetch(`${api}/products`, { signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error('api');
    products = await res.json();
  } catch {
    // An error (not an empty feed), so Google does not think every product was removed.
    return new Response('Feed is not available right now', { status: 503 });
  }

  const items = products.filter((p) => p.image || p.images?.length).map((p) => {
    const sale = p.oldPrice > p.price;
    const f = {
      id: p._id,
      title: `${p.name} Perfume ${p.size || ''}ml`.slice(0, 150),
      description: (p.description || [p.name, p.family, p.top, p.heart, p.base].filter(Boolean).join(', ')).slice(0, 5000),
      link: `${origin}/product/${p._id}`,
      image_link: `${api}/products/${p._id}/image/0`,
      availability: p.stock > 0 ? 'in_stock' : 'out_of_stock',
      price: `${sale ? p.oldPrice : p.price} PKR`,
      ...(sale ? { sale_price: `${p.price} PKR` } : {}),
      condition: 'new',
      brand: 'FD Scents',
      identifier_exists: 'no',
      google_product_category: '479',
      ...(p.isBundle ? { is_bundle: 'yes' } : {}),
    };
    return `<item>${Object.entries(f).map(([k, x]) => `<g:${k}>${esc(x)}</g:${k}>`).join('')}</item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>FD Scents</title><link>${origin}</link><description>FD Scents products</description>
${items.join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
