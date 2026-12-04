// Card payments through Safepay (hosted checkout).
// Docs: https://safepay-docs.netlify.app/build-your-integration/express-checkout
// Amounts go to Safepay in paisa (Rs. 100 = 10000).

const env = () => (process.env.SAFEPAY_ENV === 'production' ? 'production' : 'sandbox');
const host = () => (env() === 'production' ? 'https://api.getsafepay.com' : 'https://sandbox.api.getsafepay.com');
const configured = () => !!(process.env.SAFEPAY_API_KEY && process.env.SAFEPAY_SECRET_KEY);

let client;
function getClient() {
  if (!client) {
    // Loaded only when card payment is used, so the server still starts without it.
    client = require('@sfpy/node-core')(process.env.SAFEPAY_SECRET_KEY, { authType: 'secret', host: host() });
  }
  return client;
}

// Starts a payment for an order and returns the hosted checkout URL.
async function createCheckout(order, { redirectUrl, cancelUrl }) {
  const sp = getClient();
  const session = await sp.payments.session.setup({
    merchant_api_key: process.env.SAFEPAY_API_KEY,
    intent: 'CYBERSOURCE',
    mode: 'payment',
    entry_mode: 'raw',
    currency: 'PKR',
    amount: Math.round(order.total * 100),
    metadata: { order_id: String(order._id) },
    include_fees: false,
  });
  const tracker = session?.data?.tracker?.token || session?.tracker?.token;
  if (!tracker) throw new Error('Safepay did not return a tracker');

  const passport = await sp.auth.passport.create();
  const tbt = passport?.data || passport;

  const url = await sp.checkouts.payment.create({
    tracker,
    tbt,
    environment: env(),
    source: 'hosted',
    redirect_url: redirectUrl,
    cancel_url: cancelUrl,
  });
  return { tracker, url };
}

// Asks Safepay (server to server) how a payment ended up. TRACKER_ENDED means paid.
async function fetchState(tracker) {
  const res = await getClient().reporter.payments.fetch(tracker);
  const t = res?.data?.tracker || res?.tracker;
  const quote = t?.purchase_totals?.quote_amount;
  return { state: t?.state, amount: quote?.amount, currency: quote?.currency };
}

module.exports = { configured, createCheckout, fetchState };
