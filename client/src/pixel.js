// Meta (Facebook) Pixel helper. The pixel itself is loaded in index.html.
export const track = (event, data, eventID) => {
  try { gaEvent(event, data, eventID); } catch { /* same rule */ }
  try { if (typeof window !== 'undefined' && window.fbq) window.fbq('track', event, data, eventID ? { eventID } : undefined); } catch { /* tracking must never break the shop */ }
};

import { gaEvent } from './ga.js';

// Purchase is sent once per order. The order id is the event id, the same id the server sends to
// Meta's Conversions API, so Meta counts it once. A refresh of the page cannot send it again.
export const trackPurchase = (order) => {
  try {
    const key = `fd_purchase_${order._id}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch { /* storage blocked: still send it once now */ }
  track('Purchase', {
    value: order.total, currency: 'PKR', content_type: 'product',
    content_ids: order.items.map((i) => String(i.product)), num_items: order.items.reduce((n, i) => n + i.qty, 0),
    contents: order.items.map((i) => ({ id: String(i.product), name: i.name, item_price: i.price, quantity: i.qty })),
  }, String(order._id));
};

// Meta's browser cookies, sent with the order so the server event can be matched to the visitor.
export const metaCookies = () => {
  const get = (n) => document.cookie.split('; ').find((c) => c.startsWith(`${n}=`))?.slice(n.length + 1) || undefined;
  return { fbp: get('_fbp'), fbc: get('_fbc') };
};
