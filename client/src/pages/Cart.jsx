import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { track, trackPurchase, metaCookies } from '../pixel.js';
import { useDelivery, deliveryOf } from '../useDelivery.js';
import { api, money } from '../api.js';
import { payText } from '../payments.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import Bottle from '../components/Bottle.jsx';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

export default function Cart() {
  useSeo({ title: 'Your cart | FD Scents', noindex: true });
  const { items, loading, setQty, remove, clear, total } = useCart();
  const delivery = useDelivery();
  const checkoutSent = useRef(false);
  useEffect(() => {
    if (checkoutSent.current || !items.length) return;
    checkoutSent.current = true;
    track('InitiateCheckout', { value: total, currency: 'PKR', content_type: 'product', content_ids: items.map((i) => i._id), num_items: items.reduce((n, i) => n + i.qty, 0) });
  }, [items, total]);
  const deliveryFee = deliveryOf(items, delivery.fee, total, delivery.freeOver);
  const chargeable = deliveryOf(items, delivery.fee) > 0; // would delivery cost anything without the free-over offer?
  const toFree = delivery.freeOver - total;
  const [coupon, setCoupon] = useState(null); // { code, discount, freeShipping } once applied
  const [code, setCode] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const discount = coupon?.discount || 0;
  const payFee = coupon?.freeShipping ? 0 : deliveryFee;
  const grandTotal = total - discount + payFee; // the server works this out again when the order is placed
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: user?.name || '', phone: '', address: '', city: '', province: '' });
  const [methods, setMethods] = useState([]);
  const [cities, setCities] = useState([]);
  const [method, setMethod] = useState('cod');
  const [tid, setTid] = useState('');
  const [payer, setPayer] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState('');
  const [orders, setOrders] = useState([]);

  const loadOrders = () => user && api('/orders/mine').then(setOrders).catch(() => {});
  useEffect(() => { loadOrders(); }, [user]);
  useEffect(() => { api('/orders/cities').then(setCities).catch(() => {}); }, []);
  useEffect(() => {
    api('/orders/payment-methods').then((m) => {
      setMethods(m);
      const first = m.find((x) => x.enabled);
      if (first) setMethod(first.id);
    }).catch(() => {});
  }, []);

  const applyCoupon = async (c = code) => {
    setCouponMsg('');
    try { setCoupon(await api('/coupons/validate', { method: 'POST', body: { code: c, subtotal: total } })); setCode(''); }
    catch (e) { setCoupon(null); setCouponMsg(e.message); }
  };
  // The cart changed: check the coupon again for the new total.
  useEffect(() => { if (coupon) applyCoupon(coupon.code); }, [total]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const sel = methods.find((m) => m.id === method);
  const wallet = sel?.kind === 'wallet' && sel.enabled;

  const copy = async () => {
    try { await navigator.clipboard.writeText(sel.account.number); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  const place = async (e) => {
    e.preventDefault();
    if (!user) return nav('/login', { state: { from: '/cart' } });
    setError(''); setBusy(true);
    try {
      const order = await api('/orders', {
        method: 'POST',
        body: {
          items: items.map((i) => ({ product: i._id, qty: i.qty })), shipping: form, ...(coupon ? { coupon: coupon.code } : {}),
          ...metaCookies(), paymentMethod: method, ...(wallet ? { transactionId: tid, payerNumber: payer } : {}),
        },
      });
      if (method !== 'card') trackPurchase(order); // a card order is counted once it is paid (payment result page)
      clear(); setTid(''); setPayer('');
      if (method === 'card') {
        try {
          const { url } = await api(`/orders/${order._id}/pay`, { method: 'POST' });
          window.location.href = url; // on to the secure card page
          return;
        } catch (err) {
          setPlaced('Your order is saved, but the card payment could not start. Open Orders and press "Pay now".');
          setError(err.message);
        }
      } else {
        setPlaced(wallet ? 'Order placed. We will check your payment and confirm it shortly.' : 'Order placed. You pay in cash when it arrives.');
      }
      loadOrders();
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  if (authLoading) return <p className="p-16 text-center text-ink/60">Loading…</p>;
  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <Eyebrow className="mb-4 justify-center">Your bag</Eyebrow>
        <h1 className="font-display text-4xl sm:text-5xl">Sign in to see your <em>cart</em></h1>
        <p className="mt-4 text-ink/70">Your cart is saved to your account, so it follows you on any phone or computer.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/login" state={{ from: '/cart' }} className="btn-dark">Sign in</Link>
          <Link to="/register" state={{ from: '/cart' }} className="btn-line">Create account</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Eyebrow className="mb-4">Your bag</Eyebrow>
      <h1 className="font-display text-4xl sm:text-5xl md:text-6xl">Your <em>cart</em></h1>
      {placed && <p className="mt-6 rounded-xl bg-ink px-5 py-4 text-mist" role="status">{placed} You can follow it under <Link to="/orders" className="underline">Orders</Link>.</p>}

      {loading && !items.length ? (
        <p className="mt-8 text-ink/60">Loading your cart…</p>
      ) : !items.length ? (
        <p className="mt-8 text-ink/70">Your cart is empty. <Link to="/shop" className="underline">Browse fragrances</Link></p>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_24rem]">
          <ul className="divide-y divide-ink/10 self-start border-y border-ink/10">
            {items.map((i) => (
              <li key={i._id} className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[auto_1fr_auto_auto] sm:gap-x-5">
                <div className="h-20 w-20 overflow-hidden rounded-xl bg-glass/60 p-2">{i.image ? <img src={i.image} alt="" className="h-full w-full rounded-lg object-cover" /> : <Bottle color={i.color} className="h-full" />}</div>
                <div className="min-w-0">
                  <Link to={`/product/${i._id}`} className="font-display text-lg">{i.name}</Link>
                  <p className="text-sm text-ink/60">{i.size} ml · {money(i.price)}</p>
                  <button onClick={() => remove(i._id)} className="mt-1 text-sm underline underline-offset-4">Remove</button>
                </div>
                <div className="col-span-2 flex items-center justify-between sm:contents">
                  <input type="number" min="1" max={i.stock} value={i.qty} onChange={(e) => setQty(i._id, parseInt(e.target.value, 10) || 1)} className="field !w-20" aria-label={`Quantity for ${i.name}`} />
                  <span className="text-right sm:w-24">{money(i.price * i.qty)}</span>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={place} className="space-y-6">
            <div className="space-y-4">
              <h2 className="font-display text-2xl">Delivery</h2>
              {[['name', 'Full name'], ['phone', 'Phone'], ['address', 'Address'], ['city', 'City']].map(([k, l]) => (
                <div key={k}><label className="label" htmlFor={k}>{l}</label><input id={k} className="field" value={form[k]} onChange={set(k)} required list={k === 'city' ? 'city-list' : undefined} autoComplete={k === 'city' ? 'off' : undefined} /></div>
              ))}
              <div><label className="label" htmlFor="province">Province</label>
                <select id="province" className="field" value={form.province} onChange={set('province')} required>
                  <option value="">Choose your province</option>
                  {['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Azad Kashmir', 'Gilgit-Baltistan'].map((p) => <option key={p}>{p}</option>)}
                </select></div>
              <datalist id="city-list">{cities.map((c) => <option key={c} value={c} />)}</datalist>
            </div>

            <fieldset className="space-y-3">
              <legend className="font-display text-2xl">Payment</legend>
              {methods.map((m) => (
                <label key={m.id} className={`flex items-start gap-3 rounded-2xl border p-4 transition ${m.enabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'} ${method === m.id ? 'border-ink bg-white/70' : 'border-ink/15 bg-white/30'}`}>
                  <input type="radio" name="payment" value={m.id} checked={method === m.id} disabled={!m.enabled} onChange={() => setMethod(m.id)} className="mt-1 accent-ink" />
                  <span>
                    <span className="block font-medium">{m.label}{!m.enabled && <span className="ml-2 rounded-full bg-glass px-2 py-0.5 text-xs font-normal">Coming soon</span>}</span>
                    <span className="block text-sm text-ink/60">{m.note}</span>
                  </span>
                </label>
              ))}

              {wallet && (
                <div className="space-y-3 rounded-2xl bg-glass/60 p-4 text-sm">
                  <p>1. Open {sel.label} and send <b>{money(grandTotal)}</b> to:</p>
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white/70 px-4 py-3">
                    <span>
                      <span className="block text-base font-medium">{sel.account.number}</span>
                      {sel.account.title && <span className="block text-xs text-ink/60">{sel.account.title}</span>}
                    </span>
                    <button type="button" onClick={copy} className="text-xs underline underline-offset-4">{copied ? 'Copied' : 'Copy'}</button>
                  </div>
                  <p>2. Enter the transaction ID from the confirmation message.</p>
                  <div><label className="label" htmlFor="tid">Transaction ID</label><input id="tid" className="field" value={tid} onChange={(e) => setTid(e.target.value)} required minLength={6} /></div>
                  <div><label className="label" htmlFor="payer">Your {sel.label} number (optional)</label><input id="payer" className="field" value={payer} onChange={(e) => setPayer(e.target.value)} inputMode="tel" /></div>
                </div>
              )}
            </fieldset>

            <div className="space-y-1 border-t border-ink/10 pt-4 text-sm text-ink/70">
              <div className="flex justify-between"><span>Subtotal</span><span>{money(total)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{payFee ? money(payFee) : 'Free'}</span></div>
              {discount > 0 && <div className="flex justify-between text-[#34D399]"><span>Coupon {coupon.code}</span><span>− {money(discount)}</span></div>}
              {delivery.freeOver > 0 && chargeable && (
                <div className="rounded-xl border border-[#34D399]/50 bg-[#34D399]/10 px-3 py-2 text-sm">
                  {toFree > 0 ? <>Add <b>{money(toFree)}</b> more for <b>free delivery</b></> : <b className="text-[#34D399]">You got free delivery!</b>}
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-[#34D399] transition-all" style={{ width: `${Math.min(100, (total / delivery.freeOver) * 100)}%` }} /></div>
                </div>
              )}
            </div>
            <div className="border-t border-ink/10 pt-4">
              {coupon ? (
                <p className="flex items-center justify-between text-sm"><span>Coupon <b>{coupon.code}</b> applied{coupon.freeShipping ? ' (free delivery)' : ''}</span><button type="button" className="underline" onClick={() => setCoupon(null)}>Remove</button></p>
              ) : (
                <div className="flex gap-2">
                  <input className="field" placeholder="Coupon code" aria-label="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                  <button type="button" disabled={!code.trim()} onClick={() => applyCoupon()} className="btn-line shrink-0 !py-2">Apply</button>
                </div>
              )}
              {couponMsg && <p className="mt-2 text-sm text-red-400" role="alert">{couponMsg}</p>}
            </div>
            <div className="flex justify-between border-t border-ink/10 pt-4 text-lg"><span>Total</span><span>{money(grandTotal)}</span></div>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <p className="text-xs text-ink/60">Refunds are possible within 48 hours of delivery; after that, orders can be exchanged. See our <Link to="/returns" className="underline">Return policy</Link> and <Link to="/privacy" className="underline">Privacy policy</Link>.</p>
            <button disabled={busy || !sel?.enabled} className="btn-dark w-full">{user ? (busy ? 'Placing order…' : 'Place order') : 'Sign in to order'}</button>
          </form>
        </div>
      )}

      {user && orders.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-2xl">Your orders</h2>
          <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10 text-sm">
            {orders.map((o) => (
              <li key={o._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <span>
                  {new Date(o.createdAt).toLocaleDateString()} · {o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                  <span className="block text-ink/60">{payText(o)}</span>
                </span>
                <span className="flex items-center gap-4"><b>{money(o.total)}</b><span className="rounded-full bg-glass px-3 py-1 capitalize">{o.status}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
