// Payment methods the shop offers.
//  - Cash on delivery: always on.
//  - Card: automatic through Safepay; turns on when the Safepay keys are in .env.
//  - Easypaisa / JazzCash (manual, customer sends money and enters the transaction ID):
//    hidden unless you put an account number in .env.
const safepay = require('./safepay');
const clean = (v) => (v || '').trim();

function getMethods() {
  return [
    {
      id: 'cod', kind: 'cod', label: 'Cash on delivery',
      note: 'Pay in cash when your order arrives.',
      enabled: process.env.COD_ENABLED !== 'false',
    },
    {
      id: 'easypaisa', kind: 'wallet', label: 'Easypaisa',
      note: 'Send the amount from your Easypaisa app, then enter the transaction ID.',
      enabled: !!clean(process.env.EASYPAISA_NUMBER),
      account: { number: clean(process.env.EASYPAISA_NUMBER), title: clean(process.env.EASYPAISA_TITLE) },
    },
    {
      id: 'jazzcash', kind: 'wallet', label: 'JazzCash',
      note: 'Send the amount from your JazzCash app, then enter the transaction ID.',
      enabled: !!clean(process.env.JAZZCASH_NUMBER),
      account: { number: clean(process.env.JAZZCASH_NUMBER), title: clean(process.env.JAZZCASH_TITLE) },
    },
    { id: 'card', kind: 'gateway', label: 'Credit / debit card', note: 'Pay securely online. You are taken to a secure payment page.', enabled: safepay.configured() },
  ];
}

// What the browser may see. Account numbers are only sent for enabled wallets.
function publicMethods() {
  return getMethods().filter((m) => m.kind !== 'wallet' || m.enabled).map(({ id, kind, label, note, enabled, account }) => ({
    id, kind, label, note, enabled, ...(enabled && account ? { account } : {}),
  }));
}

module.exports = { getMethods, publicMethods };
