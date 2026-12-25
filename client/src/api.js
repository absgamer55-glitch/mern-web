export const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    method,
    cache: token ? 'no-store' : 'default', // visitors may reuse the 5-minute public cache
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}), // plain GETs then need no preflight
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  // Photo addresses from the server are relative to the API.
  const data = await res.text().then((t) => JSON.parse(t, (k, v) => (typeof v === 'string' && /^\/products\/[a-f0-9]{24}\/image\//.test(v) ? BASE + v : v))).catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const money = (n) => `Rs. ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;

// A product can have up to 4 photos. Older products may only have one `image` link.
export const allImages = (p) => (p?.images?.length ? p.images : p?.image ? [p.image] : []);
export const firstImage = (p) => allImages(p)[0] || '';
