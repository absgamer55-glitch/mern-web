// Meta (Facebook) Pixel helper. The pixel itself is loaded in index.html.
export const track = (event, data) => {
  try { if (typeof window !== 'undefined' && window.fbq) window.fbq('track', event, data); } catch { /* tracking must never break the shop */ }
};
