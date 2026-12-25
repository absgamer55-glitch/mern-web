import { useEffect, useState } from 'react';
import { setSettings } from '../useDelivery.js';
import { api, money } from '../api.js';

// Admin > Settings: delivery charge. Change the amount, or switch on "Free delivery".
export default function SettingsAdmin({ onMsg }) {
  const [cfg, setCfg] = useState(null);
  const [free, setFree] = useState(true);
  const [fee, setFee] = useState('0');
  const [freeOver, setFreeOver] = useState('0');
  const [wa, setWa] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/settings/public').then((s) => { setCfg(s); setFree(s.freeDelivery); setFee(String(s.deliveryFee)); setFreeOver(String(s.freeOver || 0)); setWa(s.whatsapp || ''); }).catch((e) => onMsg(e.message));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    onMsg(''); setBusy(true);
    try {
      const s = await api('/settings', { method: 'PUT', body: { freeDelivery: free, deliveryFee: Number(fee), freeOver: Number(freeOver) || 0, whatsapp: wa } });
      setWa(s.whatsapp || '');
      setSettings(s); setCfg(s); setFee(String(s.deliveryFee));
      onMsg(s.freeDelivery ? 'Saved. Delivery is now free for customers.' : `Saved. Customers now pay ${money(s.fee)} for delivery.`);
    } catch (err) { onMsg(err.message); }
    setBusy(false);
  };

  if (!cfg) return <p className="mt-8 text-ink/60">Loading…</p>;
  return (
    <form onSubmit={save} className="mt-8 max-w-md space-y-5">
      <h2 className="font-display text-2xl">Default delivery charge</h2>
      <p className="mt-1 text-sm text-ink/60">Used for fragrances without their own delivery fee (set it in Products). If a cart has several, the customer pays the highest one.</p>
      <p className="text-sm text-ink/70">Added to every new order at checkout. Orders already placed keep the charge they had.</p>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#14100F]" checked={free} onChange={(e) => setFree(e.target.checked)} />
        <span><b>Free delivery</b><br /><span className="text-sm text-ink/60">Customers pay nothing for delivery. Your charge below is kept for later.</span></span>
      </label>
      <div>
        <label className="label" htmlFor="fee">Delivery charge (Rs.)</label>
        <input id="fee" type="number" min="0" max="100000" step="1" className="field" value={fee} onChange={(e) => setFee(e.target.value)} disabled={free} required />
      </div>
      <div>
        <label className="label" htmlFor="freeOver">Free delivery on orders above (Rs.)</label>
        <input id="freeOver" type="number" min="0" step="1" className="field" value={freeOver} onChange={(e) => setFreeOver(e.target.value)} disabled={free} />
        <p className="mt-1 text-xs text-ink/60">0 = off. For example 5000: orders of Rs. 5,000 or more get free delivery, and the cart shows how much more to add.</p>
      </div>
      <div>
        <label className="label" htmlFor="wa">WhatsApp number for the chat button</label>
        <input id="wa" type="tel" className="field" placeholder="03001234567 or 923001234567" value={wa} onChange={(e) => setWa(e.target.value)} />
        <p className="mt-1 text-xs text-ink/60">Customers see a green WhatsApp button at the bottom right of every page. Leave empty to hide it.</p>
      </div>
      <p className="rounded-xl bg-glass px-4 py-3 text-sm">
        Right now customers pay: <b>{cfg.fee ? money(cfg.fee) : 'Free delivery'}</b>
      </p>
      <button className="btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
