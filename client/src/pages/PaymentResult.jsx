import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { trackPurchase } from '../pixel.js';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

// Where the customer lands after the secure card page. The server asks the payment
// provider directly whether the payment really went through.
export default function PaymentResult({ cancelled = false }) {
  useSeo({ title: 'Card payment | FD Scents', noindex: true });
  const { id } = useParams();
  const [phase, setPhase] = useState(cancelled ? 'cancelled' : 'checking');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cancelled) return undefined;
    let stop = false;
    let tries = 0;
    const run = async () => {
      try {
        const r = await api(`/orders/${id}/verify-payment`, { method: 'POST' });
        if (stop) return;
        if (r.paid) { setPhase('paid'); trackPurchase(r.order); }
        else if (++tries < 6) setTimeout(run, 3000);
        else setPhase('pending');
      } catch (e) {
        if (!stop) { setError(e.message); setPhase('error'); }
      }
    };
    run();
    return () => { stop = true; };
  }, [id, cancelled]);

  const retry = async () => {
    setBusy(true); setError('');
    try { const { url } = await api(`/orders/${id}/pay`, { method: 'POST' }); window.location.href = url; }
    catch (e) { setError(e.message); setBusy(false); }
  };

  const content = {
    checking: { title: <>Confirming your <em>payment</em></>, text: 'Please wait a moment while we check with the bank. Do not close this page.' },
    paid: { title: <>Payment <em>received</em></>, text: 'Thank you! Your order is paid and we are getting it ready.' },
    pending: { title: <>Still <em>processing</em></>, text: 'We have not seen the payment yet. It can take a few minutes. Check your order status in a little while.' },
    cancelled: { title: <>Payment <em>cancelled</em></>, text: 'No money was taken. Your order is saved, and you can pay for it whenever you are ready.' },
    error: { title: <>Something <em>went wrong</em></>, text: error || 'We could not check your payment.' },
  }[phase];

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center px-5 py-12 text-center">
      <Eyebrow className="mb-4 justify-center">Card payment</Eyebrow>
      <h1 className="font-display text-4xl sm:text-5xl" aria-live="polite">{content.title}</h1>
      <p className="mt-5 text-ink/70">{content.text}</p>
      {phase === 'checking' && <p className="mt-6 text-sm text-ink/50" role="status">Checking…</p>}
      {error && phase !== 'error' && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/orders" className="btn-dark">View my orders</Link>
        {['cancelled', 'pending', 'error'].includes(phase) && (
          <button onClick={retry} disabled={busy} className="btn-line">{busy ? 'Opening…' : 'Pay now'}</button>
        )}
        {phase === 'paid' && <Link to="/shop" className="btn-line">Keep shopping</Link>}
      </div>
    </div>
  );
}
