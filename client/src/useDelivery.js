import { useEffect, useState } from 'react';
import { api } from './api.js';

// The delivery charge set by the admin: { fee, freeDelivery }. `fee` is what a customer pays now (0 = free).
// One parcel per order, so the customer pays the highest fee among the items.
// A fragrance with no fee of its own uses the store default.
// Orders at or above `freeOver` (when set) get free delivery.
export const deliveryOf = (items, storeFee, subtotal = 0, freeOver = 0) => (freeOver > 0 && subtotal >= freeOver ? 0 : Math.max(0, ...items.map((i) => i.deliveryFee ?? storeFee)));

// One shared request for the whole app.
let request = null;
const loadSettings = () => (request ||= api('/settings/public').catch((e) => { request = null; throw e; }));
export const setSettings = (s) => { request = Promise.resolve(s); };

export function useDelivery() {
  const [d, setD] = useState({ fee: 0, freeDelivery: true, freeOver: 0, whatsapp: '', loaded: false });
  useEffect(() => {
    let alive = true;
    loadSettings().then((s) => alive && setD({ ...s, loaded: true })).catch(() => alive && setD((x) => ({ ...x, loaded: true })));
    return () => { alive = false; };
  }, []);
  return d;
}
