// Meta Conversions API: tells Meta about a purchase from the server, so it is counted even when the
// browser blocks the pixel. It uses the order id as the event id, the same id the website's pixel
// sends, so Meta counts each purchase once.
// Needs META_PIXEL_ID and META_CAPI_TOKEN in server/.env. Without them nothing is sent.
const crypto = require('crypto');

const sha = (s) => crypto.createHash('sha256').update(String(s).trim().toLowerCase()).digest('hex');
const enabled = () => !!(process.env.META_PIXEL_ID && process.env.META_CAPI_TOKEN);

// Pakistani numbers go to Meta as digits with the country code (0300... -> 92300...).
const phoneDigits = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.startsWith('0') ? `92${d.slice(1)}` : d;
};

async function purchase(order, { email, ip, userAgent, fbp, fbc } = {}) {
  if (!enabled()) return false;
  const user = { client_ip_address: ip, client_user_agent: userAgent };
  if (email) user.em = [sha(email)];
  if (order.shipping?.phone) user.ph = [sha(phoneDigits(order.shipping.phone))];
  if (fbp) user.fbp = fbp;
  if (fbc) user.fbc = fbc;
  const body = {
    data: [{
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      event_id: String(order._id),
      action_source: 'website',
      event_source_url: process.env.CLIENT_URL,
      user_data: user,
      custom_data: {
        currency: 'PKR',
        value: order.total,
        content_type: 'product',
        content_ids: order.items.map((i) => String(i.product)),
        num_items: order.items.reduce((n, i) => n + i.qty, 0),
      },
    }],
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  };
  try {
    const r = await fetch(`https://graph.facebook.com/v19.0/${process.env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(process.env.META_CAPI_TOKEN)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!r.ok) console.error('Meta Conversions API refused the event:', r.status);
    return r.ok;
  } catch (e) {
    console.error('Meta Conversions API error:', e.message); // tracking must never break an order
    return false;
  }
}

module.exports = { purchase, enabled };
