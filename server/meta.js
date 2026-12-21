// Meta (Facebook) Conversions API: sends shop events from the SERVER, so they still count when
// the browser pixel is blocked (ad-blockers, iPhone privacy). The access token only ever lives
// in server/.env (META_CAPI_TOKEN) and is never sent to the browser.
//
// The browser pixel sends the same event with the same event_id, and Meta merges the two copies.
const crypto = require('crypto');

const pixelId = () => String(process.env.META_PIXEL_ID || '').trim();
const token = () => String(process.env.META_CAPI_TOKEN || '').trim();
const version = () => String(process.env.META_API_VERSION || 'v21.0').trim();
// Both are needed: the token only works for the pixel (dataset) it was generated for.
const configured = () => {
  if (token() && !pixelId() && !configured.warned) { configured.warned = true; console.warn('Meta CAPI is off: add META_PIXEL_ID to server/.env'); }
  return !!(token() && pixelId());
};

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const clean = (s) => String(s || '').trim().toLowerCase();

// Meta wants personal details lowercased, trimmed and hashed (SHA-256).
function hashedUser({ user, shipping, fbp, fbc, ip, ua }) {
  const d = {};
  const email = clean(user?.email);
  if (email) d.em = [sha(email)];
  const raw = String(shipping?.phone || user?.phone || '').replace(/\D/g, '');
  if (raw) {
    let ph = raw;
    if (ph.startsWith('00')) ph = ph.slice(2);
    if (ph.startsWith('0')) ph = '92' + ph.slice(1); // 0300... -> 92300...
    else if (!ph.startsWith('92') && ph.length === 10) ph = '92' + ph; // 300... -> 92300...
    d.ph = [sha(ph)];
  }
  const name = clean(shipping?.name || user?.name).replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean);
  if (name[0]) d.fn = [sha(name[0])];
  if (name.length > 1) d.ln = [sha(name[name.length - 1])];
  const city = clean(shipping?.city).replace(/[^\p{L}]/gu, '');
  if (city) d.ct = [sha(city)];
  d.country = [sha('pk')];
  if (user?._id || user?.id) d.external_id = [sha(String(user._id || user.id))];
  if (fbp) d.fbp = String(fbp).slice(0, 120);
  if (fbc) d.fbc = String(fbc).slice(0, 200);
  if (ip) d.client_ip_address = ip;
  if (ua) d.client_user_agent = String(ua).slice(0, 400);
  return d;
}

// Fire-and-forget: a Meta problem must never break an order or a page. Resolves true/false.
async function sendEvent({ name, eventId, url, user, shipping, fbp, fbc, req, custom }) {
  if (!configured()) return false;
  try {
    const event = {
      event_name: name,
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      action_source: 'website',
      user_data: hashedUser({ user, shipping, fbp, fbc, ip: req?.ip, ua: req?.get?.('user-agent') }),
    };
    if (url) event.event_source_url = String(url).slice(0, 500);
    if (custom) event.custom_data = custom;
    const body = { data: [event], access_token: token() };
    if (process.env.META_TEST_EVENT_CODE) body.test_event_code = String(process.env.META_TEST_EVENT_CODE).trim();

    const res = await fetch(`https://graph.facebook.com/${version()}/${pixelId()}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      console.warn('Meta CAPI rejected', name, res.status, j?.error?.message || '');
      return false;
    }
    return true;
  } catch (e) {
    console.warn('Meta CAPI error', name, e?.message || e);
    return false;
  }
}

// Order lines -> Meta's custom_data.
const orderCustomData = (order) => ({
  currency: 'PKR',
  value: order.total,
  content_type: 'product',
  content_ids: order.items.map((i) => String(i.product)),
  contents: order.items.map((i) => ({ id: String(i.product), quantity: i.qty, item_price: i.price })),
  num_items: order.items.reduce((n, i) => n + i.qty, 0),
  order_id: String(order._id),
});

module.exports = { configured, sendEvent, orderCustomData };
