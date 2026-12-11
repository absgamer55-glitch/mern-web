import { useEffect, useState } from 'react';
import { api } from './api.js';

// The delivery charge set by the admin: { fee, freeDelivery }. `fee` is what a customer pays now (0 = free).
export function useDelivery() {
  const [d, setD] = useState({ fee: 0, freeDelivery: true, loaded: false });
  useEffect(() => {
    let alive = true;
    api('/settings/public').then((s) => alive && setD({ ...s, loaded: true })).catch(() => alive && setD((x) => ({ ...x, loaded: true })));
    return () => { alive = false; };
  }, []);
  return d;
}
