import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api.js';
import { shortId } from '../components/TicketThread.jsx';
import { payText } from '../payments.js';
import { COURIERS } from '../couriers.js';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'];

function Progress({ status }) {
  if (status === 'cancelled' || status === 'returned') return <span className="rounded-full bg-glass px-3 py-1 text-sm capitalize">{status}</span>;
  const at = STEPS.indexOf(status === 'packed' ? 'confirmed' : status); // packed shows as confirmed for the customer
  return (
    <ol className="flex w-full max-w-md items-center" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span className={`h-3 w-3 rounded-full ${i <= at ? 'bg-resin' : 'bg-ink/20'}`} />
            <span className={`text-[11px] capitalize sm:text-xs ${i === at ? 'font-medium' : 'text-ink/60'}`}>{s}</span>
          </div>
          {i < STEPS.length - 1 && <span className={`mx-1 mb-5 h-px sm:mx-2 flex-1 ${i < at ? 'bg-resin' : 'bg-ink/20'}`} />}
        </li>
      ))}
    </ol>
  );
}

const niceStatus = (c) => (c ? c.charAt(0) + c.slice(1).toLowerCase().replace(/_/g, ' ') : '');

function TrackingInfo({ o }) {
  const [copied, setCopied] = useState(false);
  if (!o.trackingNumber) return null;
  const c = COURIERS[o.courier] || Object.values(COURIERS)[0];
  const copy = async () => {
    try { await navigator.clipboard.writeText(o.trackingNumber); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };
  return (
    <div className="mt-4 rounded-2xl bg-white/50 p-4">
      <p>
        Shipped with <b>{c.name}{o.carrier ? ` (${o.carrier})` : ''}</b> · Tracking no. <b>{o.trackingNumber}</b>
        <button onClick={copy} className="ml-3 text-xs underline underline-offset-4">{copied ? 'Copied' : 'Copy'}</button>
      </p>
      {o.courierStatus && <p className="mt-1">Courier status: <b>{niceStatus(o.courierStatus)}</b></p>}
      <a href={c.trackUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block underline underline-offset-4">Track on {c.name} →</a>
      <span className="ml-2 text-xs text-ink/50">paste your tracking number there</span>
      {o.trackingEvents?.length > 0 && (
        <ol className="mt-3 space-y-1 border-l border-ink/20 pl-4 text-ink/80">
          {[...o.trackingEvents].reverse().map((ev, i) => (
            <li key={i}><span className="text-ink/50">{new Date(ev.at).toLocaleString()}</span> · {ev.message}{ev.location ? ` (${ev.location})` : ''}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

// A titled list of orders (Active / Delivered / Cancelled).
function Group({ title, hint, list, render, empty }) {
  if (!list.length && !empty) return null;
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="font-display text-2xl sm:text-3xl">{title} <span className="text-base text-ink/50">({list.length})</span></h2>
        {hint && <span className="text-sm text-ink/50">{hint}</span>}
      </div>
      {!list.length ? <p className="mt-4 text-ink/60">{empty}</p> : <div className="mt-5 space-y-5">{list.map(render)}</div>}
    </section>
  );
}

export default function Orders() {
  useSeo({ title: 'Your orders | FD Scents', noindex: true });
  const [orders, setOrders] = useState([]);
  const [state, setState] = useState('loading');
  const [note, setNote] = useState('');

  useEffect(() => {
    api('/orders/mine').then((d) => { setOrders(d); setState('ok'); }).catch(() => setState('error'));
  }, []);

  const payNow = async (o) => {
    try { const { url } = await api(`/orders/${o._id}/pay`, { method: 'POST' }); window.location.href = url; }
    catch (e) { setNote(e.message); }
  };
  const check = async (o) => {
    try {
      const r = await api(`/orders/${o._id}/verify-payment`, { method: 'POST' });
      setOrders((cur) => cur.map((x) => (x._id === o._id ? r.order : x)));
      setNote(r.paid ? 'Payment confirmed. Thank you!' : 'We have not received this payment yet.');
    } catch (e) { setNote(e.message); }
  };

  // Customer cancel: only before the parcel is shipped.
  const REASONS = ['Ordered by mistake', 'Found a better price', 'Delivery is taking too long', 'Want to change the address or items', 'Other'];
  const [cancelFor, setCancelFor] = useState(null);
  const [reason, setReason] = useState('');
  const [why, setWhy] = useState('');
  const [cBusy, setCBusy] = useState(false);
  const canCancel = (o) => ['pending', 'confirmed'].includes(o.status) && !o.trackingNumber;
  const doCancel = async (o) => {
    if (!reason) return setNote('Please choose a reason.');
    setCBusy(true);
    try {
      const upd = await api(`/orders/${o._id}/cancel`, { method: 'POST', body: { reason, note: why } });
      setOrders((cur) => cur.map((x) => (x._id === upd._id ? upd : x)));
      setCancelFor(null); setReason(''); setWhy('');
      setNote(o.paymentStatus === 'paid' ? 'Order cancelled. Contact support for your refund.' : 'Your order has been cancelled.');
    } catch (e) { setNote(e.message); }
    setCBusy(false);
  };

  // Live status from the courier for parcels that are still on their way.
  useEffect(() => {
    if (state !== 'ok') return;
    orders
      .filter((o) => o.courier === 'instaworld' && o.trackingNumber && !['delivered', 'returned', 'cancelled'].includes(o.status))
      .slice(0, 5)
      .forEach(async (o) => {
        try {
          const upd = await api(`/orders/${o._id}/refresh-tracking`, { method: 'POST' });
          setOrders((cur) => cur.map((x) => (x._id === upd._id ? upd : x)));
        } catch { /* keep what we have */ }
      });
  }, [state]);

  const active = orders.filter((o) => ['pending', 'confirmed', 'packed', 'shipped'].includes(o.status));
  const delivered = orders.filter((o) => o.status === 'delivered');
  const closed = orders.filter((o) => ['cancelled', 'returned'].includes(o.status));

  const renderOrder = (o, compact) => (
    <article key={o._id} className={`rounded-3xl border border-ink/10 p-5 shadow-sm text-sm ${compact ? 'bg-white/60' : 'bg-white'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl">Order {shortId(o._id)}</h3>
          <p className="text-ink/60">Placed {new Date(o.createdAt).toLocaleDateString()}</p>
        </div>
        <b className="text-lg">{money(o.total)}</b>
      </div>
      {!compact && <div className="mt-5"><Progress status={o.status} /></div>}
      {compact && <p className="mt-2"><span className="rounded-full bg-glass px-3 py-1 capitalize">{o.status}</span>{o.cancelReason && <span className="ml-2 text-ink/60">Reason: {o.cancelReason}</span>}</p>}
      <ul className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
        {o.items.map((i, k) => (
          <li key={k} className="flex justify-between py-2"><span>{i.name} × {i.qty}</span><span>{money(i.price * i.qty)}</span></li>
        ))}
        {o.subtotal != null && <li className="flex justify-between py-2 text-ink/70"><span>Delivery</span><span>{o.deliveryFee ? money(o.deliveryFee) : 'Free'}</span></li>}
      </ul>
      <p className="mt-3">Payment: <b>{payText(o)}</b></p>
      {o.paymentMethod === 'card' && o.paymentStatus !== 'paid' && o.status !== 'cancelled' && (
        <div className="mt-3 flex flex-wrap gap-3">
          <button onClick={() => payNow(o)} className="btn-dark !py-2">Pay now</button>
          <button onClick={() => check(o)} className="btn-line !py-2">I already paid, check status</button>
        </div>
      )}
      {!compact && canCancel(o) && cancelFor !== o._id && <button onClick={() => { setCancelFor(o._id); setNote(''); }} className="btn-line mt-3 !py-2 !text-red-700">Cancel order</button>}
      {!compact && ['packed', 'shipped'].includes(o.status) && <p className="mt-3 rounded-xl bg-glass px-3 py-2 text-ink/70">This order is already packed or shipped, so it can no longer be cancelled online. Please contact support.</p>}
      {cancelFor === o._id && (
        <div className="mt-3 rounded-2xl border border-red-300/60 bg-red-500/5 p-4">
          <p className="font-medium">Why are you cancelling?</p>
          <div className="mt-2 space-y-1.5">
            {REASONS.map((r) => <label key={r} className="flex items-center gap-2"><input type="radio" name={`r-${o._id}`} checked={reason === r} onChange={() => setReason(r)} /> {r}</label>)}
          </div>
          <textarea className="field mt-3" rows="2" maxLength="300" placeholder={reason === 'Other' ? 'Tell us the reason' : 'More details (optional)'} value={why} onChange={(e) => setWhy(e.target.value)} />
          <div className="mt-3 flex gap-3">
            <button disabled={cBusy} onClick={() => doCancel(o)} className="btn-dark !py-2">{cBusy ? 'Cancelling…' : 'Confirm cancellation'}</button>
            <button onClick={() => setCancelFor(null)} className="btn-line !py-2">Keep my order</button>
          </div>
        </div>
      )}
      {!compact && <TrackingInfo o={o} />}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-ink/60">
        <span>Deliver to {o.shipping?.name}, {o.shipping?.address}, {o.shipping?.city}</span>
        <Link to={`/support?order=${o._id}`} className="text-ink underline underline-offset-4">Get help with this order</Link>
      </div>
    </article>
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Eyebrow className="mb-4">Tracking</Eyebrow>
      <h1 className="font-display text-4xl sm:text-5xl md:text-6xl">Your <em>orders</em></h1>
      {state === 'loading' && <p className="mt-8 text-ink/60">Loading…</p>}
      {state === 'error' && <p className="mt-8">Couldn't load your orders. Try again in a moment.</p>}
      {state === 'ok' && !orders.length && (
        <p className="mt-8 text-ink/70">You haven't ordered yet. <Link to="/shop" className="underline">Browse fragrances</Link></p>
      )}

      {note && <p className="mt-6 rounded-xl bg-glass px-4 py-3 text-sm" role="status">{note}</p>}
      {state === 'ok' && orders.length > 0 && (
        <>
          <Group title="Active orders" hint="On their way to you" list={active} empty="No active orders right now." render={(o) => renderOrder(o, false)} />
          <Group title="Delivered" hint="Already with you" list={delivered} render={(o) => renderOrder(o, true)} />
          {closed.length > 0 && <Group title="Cancelled & returned" list={closed} render={(o) => renderOrder(o, true)} />}
        </>
      )}
    </div>
  );
}
