import { useEffect } from 'react';

export const SITE = {
  name: 'FD Scents',
  title: 'FD Scents | Luxury Perfumes in Pakistan',
  description:
    'Shop luxury perfumes from FD Scents: woody, floral, citrus, amber and fresh fragrances delivered across Pakistan. Pay on delivery.',
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const clip = (text, max) => {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};

// Photos are stored in the database, so search engines and share previews need a real address for them.
export const productImageUrl = (p, i = 0) => {
  const list = p.images?.length ? p.images : p.image ? [p.image] : [];
  if (!list[i]) return '';
  return /^https?:\/\//i.test(list[i]) ? list[i] : `${API}/products/${p._id}/image/${i}`;
};

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) { el?.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) { el?.remove(); return; }
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', 'canonical'); document.head.appendChild(el); }
  el.setAttribute('href', href);
}

function setJsonLd(data) {
  let el = document.getElementById('page-jsonld');
  if (!data) { el?.remove(); return; }
  if (!el) { el = document.createElement('script'); el.id = 'page-jsonld'; el.type = 'application/ld+json'; document.head.appendChild(el); }
  el.textContent = JSON.stringify(data);
}

// Sets the page title, description, share-preview tags and (for products) Google's product data.
export function useSeo({ title, description, image, type = 'website', noindex = false, path, jsonLd } = {}) {
  const key = JSON.stringify([title, description, image, type, noindex, path, jsonLd]);
  useEffect(() => {
    const t = title || SITE.title;
    const d = description || SITE.description;
    const url = window.location.origin + (path ?? window.location.pathname);
    const img = image || `${window.location.origin}/og-default.png`;

    document.title = t;
    setMeta('name', 'description', d);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    setCanonical(noindex ? '' : url);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:site_name', SITE.name);
    setMeta('property', 'og:title', t);
    setMeta('property', 'og:description', d);
    setMeta('property', 'og:url', noindex ? '' : url);
    setMeta('property', 'og:image', img);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', t);
    setMeta('name', 'twitter:description', d);
    setMeta('name', 'twitter:image', img);
    setJsonLd(jsonLd);
  }, [key]);
}

// Everything a product page tells search engines.
export function productSeo(p) {
  const imgs = (p.images?.length ? p.images : p.image ? [p.image] : []).map((_, i) => productImageUrl(p, i)).filter(Boolean);
  const notes = [p.top, p.heart, p.base].filter(Boolean).join('; ');
  const description = clip(
    p.description || `${p.name} is a ${p.isBundle ? 'bundle pack of perfumes' : `${String(p.family).toLowerCase()} perfume`} (${p.size} ml) from ${SITE.name}.${notes ? ` Notes: ${notes}.` : ''} Pay on delivery.`,
    155
  );
  const url = `${window.location.origin}/product/${p._id}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: clip(p.description || description, 500),
    ...(imgs.length ? { image: imgs } : {}),
    sku: String(p._id),
    category: p.isBundle ? 'Bundle pack' : `${p.family} perfume`,
    brand: { '@type': 'Brand', name: SITE.name },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'PKR',
      price: String(p.price),
      itemCondition: 'https://schema.org/NewCondition',
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
  if (p.ratingCount > 0) {
    jsonLd.aggregateRating = { '@type': 'AggregateRating', ratingValue: String(p.ratingAvg), reviewCount: String(p.ratingCount) };
  }
  return {
    title: `${p.name} ${p.isBundle ? 'Bundle Pack' : `${p.family} Perfume ${p.size}ml`} | ${SITE.name}`,
    description,
    image: imgs[0],
    type: 'product',
    path: `/product/${p._id}`,
    jsonLd,
  };
}
