import { useEffect, useState } from 'react';
import { api, money } from '../api.js';

// Admin > Settings: delivery charge. Change the amount, or switch on "Free delivery".
export default function SettingsAdmin({ onMsg }) {
  const [cfg, setCfg] = useState(null);
  const [free, setFree] = useState(true);
  const [fee, setFee] = useState('0');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/settings/public').then((s) => { setCfg(s); setFree(s.freeDelivery); setFee(String(s.deliveryFee)); }).catch((e) => onMsg(e.message));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    onMsg(''); setBusy(true);
    try {
      const s = await api('/settings', { method: 'PUT', body: { freeDelivery: free, deliveryFee: Number(fee) } });
      setCfg(s); setFee(String(s.deliveryFee));
      onMsg(s.freeDelivery ? 'Saved. Delivery is now free for customers.' : `Saved. Customers now pay ${money(s.fee)} for delivery.`);
    } catch (err) { onMsg(err.message); }
    setBusy(false);
  };

  if (!cfg) return <p className="mt-8 text-ink/60">Loading…</p>;
  return (
    <form onSubmit={save} className="mt-8 max-w-md space-y-5">
      <h2 className="font-display text-2xl">Delivery charge</h2>
      <p className="text-sm text-ink/70">Added to every new order at checkout. Orders already placed keep the charge they had.</p>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#14100F]" checked={free} onChange={(e) => setFree(e.target.checked)} />
        <span><b>Free delivery</b><br /><span className="text-sm text-ink/60">Customers pay nothing for delivery. Your charge below is kept for later.</span></span>
      </label>
      <div>
        <label className="label" htmlFor="fee">Delivery charge (Rs.)</label>
        <input id="fee" type="number" min="0" max="100000" step="1" className="field" value={fee} onChange={(e) => setFee(e.target.value)} disabled={free} required />
      </div>
      <p className="rounded-xl bg-glass px-4 py-3 text-sm">
        Right now customers pay: <b>{cfg.fee ? money(cfg.fee) : 'Free delivery'}</b>
      </p>
      <button className="btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
