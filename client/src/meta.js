// Meta Pixel helpers. Every shop event is sent twice with the SAME event id:
// once by the browser pixel (fbq) and once by our server (Conversions API).
// Meta merges the two copies, so nothing is counted double and nothing is lost to ad-blockers.
import { api } from './api.js';

const cookie = (name) => {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : '';
};
export const metaIds = () => ({ fbp: cookie('_fbp'), fbc: cookie('_fbc') });

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const pixel = (...args) => { try { if (typeof window.fbq === 'function') window.fbq(...args); } catch { /* tracking must never break the shop */ } };

// contents: [{ id, qty, price }]
export function track(event, contents = []) {
  const eventId = newId();
  const value = contents.reduce((n, c) => n + (c.qty || 1) * (c.price || 0), 0);
  pixel('track', event, {
    content_type: 'product', content_ids: contents.map((c) => c.id), value, currency: 'PKR',
    contents: contents.map((c) => ({ id: c.id, quantity: c.qty || 1, item_price: c.price })),
    num_items: contents.reduce((n, c) => n + (c.qty || 1), 0),
  }, { eventID: eventId });
  api('/meta/event', {
    method: 'POST',
    body: { event, eventId, url: window.location.href, ...metaIds(), contents: contents.map((c) => ({ id: c.id, qty: c.qty || 1 })) },
  }).catch(() => {});
}

// Purchase: the server sends its own copy (id `purchase_<orderId>`), so here only the browser pixel fires.
export function trackPurchase(order) {
  if (!order?._id) return;
  const key = `purchase_${order._id}`;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
  pixel('track', 'Purchase', {
    content_type: 'product', currency: 'PKR', value: order.total,
    content_ids: (order.items || []).map((i) => String(i.product)),
    contents: (order.items || []).map((i) => ({ id: String(i.product), quantity: i.qty, item_price: i.price })),
    num_items: (order.items || []).reduce((n, i) => n + i.qty, 0),
  }, { eventID: key });
}
