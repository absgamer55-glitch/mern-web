import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Stars from './Stars.jsx';
import Eyebrow from './Eyebrow.jsx';

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)} onMouseEnter={() => setHover(n)}
          className={`p-1 transition ${n <= shown ? 'text-gold' : 'text-ink/20'}`}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" /></svg>
        </button>
      ))}
    </div>
  );
}

export default function Reviews({ productId, onSummary }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [data, setData] = useState({ reviews: [], counts: {}, count: 0, avg: 0 });
  const [state, setState] = useState('loading');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const mine = user && data.reviews.find((r) => String(r.user) === String(user.id));

  const load = () =>
    api(`/products/${productId}/reviews`)
      .then((d) => { setData(d); setState('ok'); onSummary?.({ avg: d.avg, count: d.count }); })
      .catch(() => setState('error'));

  useEffect(() => { setState('loading'); load(); }, [productId]);
  useEffect(() => {
    if (mine) { setRating(mine.rating); setComment(mine.comment || ''); }
  }, [mine?._id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setMsg('Tap the stars to choose a rating.');
    setBusy(true); setMsg('');
    try {
      await api(`/products/${productId}/reviews`, { method: 'POST', body: { rating, comment } });
      setMsg(mine ? 'Your review was updated.' : 'Thank you for your review!');
      await load();
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  };

  const remove = async (r) => {
    if (!confirm('Delete this review?')) return;
    try {
      await api(`/products/${productId}/reviews/${r._id}`, { method: 'DELETE' });
      if (mine && r._id === mine._id) { setRating(0); setComment(''); }
      setMsg(''); await load();
    } catch (err) { setMsg(err.message); }
  };

  return (
    <section id="reviews" className="mx-auto max-w-6xl scroll-mt-28 px-5 pt-16">
      <Eyebrow className="mb-6">Reviews</Eyebrow>
      <h2 className="font-display text-3xl md:text-4xl">What customers <em>say</em></h2>

      <div className="mt-8 grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-14">
        <aside className="self-start rounded-3xl bg-surface shadow-sm p-6">
          <div className="flex items-end gap-3">
            <span className="font-display text-6xl leading-none">{data.count ? data.avg.toFixed(1) : '–'}</span>
            <span className="pb-1 text-sm text-ink/60">out of 5</span>
          </div>
          <Stars value={data.avg} size={22} className="mt-3" />
          <p className="mt-2 text-sm text-ink/60">{data.count} review{data.count === 1 ? '' : 's'}</p>
          <div className="mt-5 space-y-2 text-sm">
            {[5, 4, 3, 2, 1].map((n) => (
              <div key={n} className="flex items-center gap-3">
                <span className="w-3 text-right">{n}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
                  <span className="block h-full rounded-full bg-gold" style={{ width: data.count ? `${((data.counts[n] || 0) / data.count) * 100}%` : 0 }} />
                </span>
                <span className="w-6 text-ink/60">{data.counts[n] || 0}</span>
              </div>
            ))}
          </div>
        </aside>

        <div>
          {user ? (
            <form onSubmit={submit} className="rounded-3xl bg-surface shadow-sm p-5 sm:p-6">
              <h3 className="font-display text-xl">{mine ? 'Your review' : 'Write a review'}</h3>
              <div className="mt-3"><StarPicker value={rating} onChange={setRating} /></div>
              <label className="label mt-4" htmlFor="review-text">Your thoughts (optional)</label>
              <textarea id="review-text" rows="4" maxLength={1000} className="field" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How does it smell? How long does it last?" />
              {msg && <p className="mt-3 text-sm text-resin" role="status">{msg}</p>}
              <div className="mt-4 flex flex-wrap gap-3">
                <button disabled={busy} className="btn-dark !py-2.5">{busy ? 'Saving…' : mine ? 'Update review' : 'Post review'}</button>
                {mine && <button type="button" className="btn-line !py-2.5" onClick={() => remove(mine)}>Delete my review</button>}
              </div>
            </form>
          ) : (
            <p className="rounded-3xl bg-surface shadow-sm p-5 sm:p-6">
              <Link to="/login" state={{ from: pathname }} className="underline underline-offset-4">Sign in</Link> to write a review.
            </p>
          )}

          <div className="mt-8 divide-y divide-ink/10">
            {state === 'loading' && <p className="py-6 text-ink/60">Loading reviews…</p>}
            {state === 'error' && <p className="py-6">Couldn't load reviews right now.</p>}
            {state === 'ok' && !data.reviews.length && <p className="py-6 text-ink/60">No reviews yet. Be the first to share what you think.</p>}
            {data.reviews.map((r) => (
              <article key={r._id} className="py-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} size={16} />
                  <b>{r.name}</b>
                  {r.verified && <span className="rounded-full bg-glass px-2 py-0.5 text-xs">Verified buyer</span>}
                  <span className="text-sm text-ink/50">{new Date(r.createdAt).toLocaleDateString()}</span>
                  {user?.role === 'admin' && !(mine && r._id === mine._id) && (
                    <button onClick={() => remove(r)} className="ml-auto text-xs text-red-400 underline">Delete</button>
                  )}
                </div>
                {r.comment && <p className="mt-2 whitespace-pre-line text-ink/80">{r.comment}</p>}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
