// Google Analytics 4. Set VITE_GA4_ID (like G-XXXXXXXXXX) to switch it on.
const ID = import.meta.env.VITE_GA4_ID;
const secret = (path) => /^\/(reset-password|unsubscribe)\//.test(path); // private links: never sent to Google
let ready = false;

function gtag() { window.dataLayer.push(arguments); }

export function gaPage(path) {
  if (!ID || secret(path)) return;
  if (!ready) {
    ready = true;
    window.dataLayer = window.dataLayer || [];
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', ID, { send_page_view: false });
  }
  const page_location = window.location.origin + path;
  gtag('set', { page_location });
  gtag('event', 'page_view', { page_location });
}

const NAMES = { ViewContent: 'view_item', AddToCart: 'add_to_cart', InitiateCheckout: 'begin_checkout', Purchase: 'purchase' };

// Takes the same data as the Meta Pixel event, so both are sent from one place.
export function gaEvent(event, data = {}, id) {
  if (!ready || !NAMES[event]) return;
  const items = data.contents
    ? data.contents.map((c) => ({ item_id: c.id, item_name: c.name, price: c.item_price, quantity: c.quantity }))
    : (data.content_ids || []).map((i) => ({ item_id: i, item_name: data.content_name }));
  gtag('event', NAMES[event], { value: data.value, currency: data.currency, items, ...(event === 'Purchase' ? { transaction_id: id } : {}) });
}
