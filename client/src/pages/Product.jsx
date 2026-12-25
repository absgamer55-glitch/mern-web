import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api, money, allImages } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import Bottle from '../components/Bottle.jsx';
import Eyebrow from '../components/Eyebrow.jsx';
import Stars from '../components/Stars.jsx';
import { track } from '../pixel.js';
import { useDelivery } from '../useDelivery.js';
import Reviews from '../components/Reviews.jsx';
import { useSeo, productSeo } from '../seo.js';

const chips = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

function Lightbox({ images, index, setIndex, onClose, name }) {
  const n = images.length;
  const go = (d) => setIndex((index + d + n) % n);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  });
  const arrow = 'absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={onClose}>
      <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {n > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous photo" className={`${arrow} left-3`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next photo" className={`${arrow} right-3`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </>
      )}
      <img src={images[index]} alt={`${name}, photo ${index + 1} of ${n}`} className="max-h-[85vh] max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
      <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-sm text-white">{index + 1} / {n}</span>
    </div>
  );
}

export default function Product() {
  const { id } = useParams();
  const nav = useNavigate();
  const { add } = useCart();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [rating, setRating] = useState(null);
  const [cartMsg, setCartMsg] = useState('');

  useEffect(() => { setActive(0); setQty(1); api(`/products/${id}`).then(setP).catch((e) => setError(e.message)); }, [id]);

  const delivery = useDelivery();
  const shipFee = p?.deliveryFee ?? delivery.fee;
  useEffect(() => { if (p) track('ViewContent', { content_ids: [p._id], content_name: p.name, content_type: 'product', value: p.price, currency: 'PKR' }); }, [p?._id]);
  useSeo(p ? productSeo(p) : { title: 'Perfume | FD Scents', noindex: true });

  if (error) return <p className="p-16 text-center">{error}. <Link to="/shop" className="underline">Back to shop</Link></p>;
  if (!p) return <p className="p-16 text-center text-ink/60">Loading…</p>;

  const imgs = allImages(p);
  const soldOut = p.stock === 0;
  const tint = { background: `linear-gradient(160deg, ${p.color}55, ${p.color}18)` };
  const notes = [
    ['Top', 'The first impression', p.top],
    ['Heart', 'The character', p.heart],
    ['Base', 'What lingers', p.base],
  ].filter(([, , v]) => !p.isBundle && chips(v).length);

  return (
    <div className="nav-dark bg-[#0B0710] text-ink">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-5 md:grid-cols-2 md:gap-12 md:py-12">
        <div className="self-start md:sticky md:top-28">
          <button
            type="button" onClick={() => imgs.length && setZoom(true)} style={tint} disabled={!imgs.length}
            className="relative block w-full overflow-hidden rounded-[2rem] bg-glass/60 shadow-soft" aria-label={imgs.length ? 'Zoom photo' : undefined}
          >
            {imgs.length ? (
              <>
                <img src={imgs[active]} alt={`${p.name}, photo ${active + 1}`} fetchpriority="high" decoding="async" className="aspect-square w-full object-cover" />
                <span className="absolute bottom-3 right-3 rounded-full bg-white/80 px-3 py-1 text-xs">Tap to zoom</span>
              </>
            ) : (
              <div className="flex aspect-square items-center justify-center p-8 sm:p-12"><Bottle color={p.color} className="h-full" /></div>
            )}
          </button>
          {imgs.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {imgs.map((src, i) => (
                <button key={i} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === active}
                  className={`overflow-hidden rounded-xl border-2 transition ${i === active ? 'border-ink' : 'border-transparent opacity-75 hover:opacity-100'}`}>
                  <img src={src} alt="" loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <span className="inline-block rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">{p.isBundle ? 'Bundle' : `${p.family} · ${p.size} ml`}</span>
          <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{p.name}</h1>
          {rating && rating.count > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm">
              <Stars value={rating.avg} size={18} />
              <span>{rating.avg.toFixed(1)} · {rating.count} review{rating.count === 1 ? '' : 's'}</span>
            </a>
          )}
          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-4xl font-semibold text-gold">{money(p.price)}</span>
            {p.oldPrice > p.price && <>
              <s className="text-lg text-ink/50">{money(p.oldPrice)}</s>
              <span className="rounded-full bg-[#E11D5B] px-3 py-1 text-xs font-semibold text-white">Save {Math.round((1 - p.price / p.oldPrice) * 100)}%</span>
            </>}
          </div>
          <div className="mt-6 h-px bg-gradient-to-r from-gold/50 to-transparent" />

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-ink/15 bg-white shadow-sm">
              <button className="px-4 py-3" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Fewer">−</button>
              <span className="w-8 text-center">{qty}</span>
              <button className="px-4 py-3" onClick={() => setQty((q) => Math.min(p.stock || 1, q + 1))} aria-label="More">+</button>
            </div>
            <button disabled={soldOut} className="btn-line flex-1" onClick={async () => {
              setCartMsg('');
              const r = await add(p, qty);
              if (r === true) setCartMsg('added');
              else if (typeof r === 'string') setCartMsg(r);
            }}>
              {soldOut ? 'Sold out' : 'Add to cart'}
            </button>
            <button disabled={soldOut} className="btn cta-shine w-full bg-gradient-to-r from-[#F6D58E] to-[#D99A32] text-night disabled:opacity-50" onClick={async () => {
              setCartMsg('');
              const r = await add(p, qty);
              if (r === true) nav('/cart');
              else if (typeof r === 'string') setCartMsg(r);
            }}>
              {soldOut ? 'Sold out' : 'Buy now'}
            </button>
          </div>
          {cartMsg === 'added' && <p className="mt-3 text-sm text-[#34D399]" role="status">Added to your cart. <Link to="/cart" className="underline">View cart</Link></p>}
          {cartMsg && cartMsg !== 'added' && <p className="mt-3 text-sm text-red-400" role="alert">{cartMsg}</p>}
          {!soldOut && p.stock < 6 && <p className="mt-3 text-sm font-medium text-[#FF8FB3]">Only {p.stock} left.</p>}

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[['Pay on delivery', 'Cash, Easypaisa or JazzCash', '#34D399'],
              ['Carefully packed', 'Wrapped well before it ships', '#FF8FB3'],
              ['Delivery', !delivery.loaded ? '…' : shipFee ? `${money(shipFee)} per order${delivery.freeOver > 0 ? `, free above ${money(delivery.freeOver)}` : ''}` : 'Free', '#7DD3FC']].map(([t, d, c]) => (
              <div key={t} className="rounded-2xl border px-4 py-3" style={{ borderColor: `${c}66`, background: `${c}14` }}>
                <b className="block text-sm" style={{ color: c }}>{t}</b>
                <span className="text-xs text-ink/80">{d}</span>
              </div>
            ))}
          </div>

          {p.isBundle && p.bundleItems?.length > 0 && (
            <div className="mt-6 rounded-2xl border border-gold/40 bg-gold/5 px-4 py-3 text-sm">
              <b className="font-display text-lg">Bundle pack includes</b>
              <ul className="mt-2 space-y-1">{p.bundleItems.map((b) => <li key={b.product}><Link to={`/product/${b.product}`} className="underline">{b.name}</Link></li>)}</ul>
            </div>
          )}
        </div>
      </div>

      {(p.description || notes.length > 0) && (
        <section className="mx-auto max-w-6xl px-5 pb-4 pt-6 md:pt-10">
          <Eyebrow className="mb-8">The details</Eyebrow>
          {p.description && (
            <div className="max-w-3xl">
              <h2 className="font-display text-2xl">About this <em>fragrance</em></h2>
              <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-ink/85">{p.description}</p>
            </div>
          )}
          {notes.length > 0 && (
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {notes.map(([label, tag, v]) => {
                const c = { Top: '#FFD27A', Heart: '#FF8FB3', Base: '#C4A3FF' }[label] || '#E8B65A';
                return (
                  <div key={label} className="rounded-3xl border p-5" style={{ borderColor: `${c}55`, background: `linear-gradient(160deg, ${c}1F, transparent)` }}>
                    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: c }}>{tag}</p>
                    <h3 className="mt-1 font-display text-xl">{label} notes</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {chips(v).map((x) => <span key={x} className="rounded-full border px-3 py-1 text-sm" style={{ borderColor: `${c}66` }}>{x}</span>)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {!soldOut && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-gold/30 bg-[#0F0A14]/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="min-w-0 flex-1"><p className="truncate text-sm">{p.name}</p><b className="text-gold">{money(p.price)}</b></div>
          <button className="btn cta-shine bg-gradient-to-r from-[#F6D58E] to-[#D99A32] !py-2.5 text-night" onClick={async () => { const r = await add(p, qty); if (r === true) nav('/cart'); else if (typeof r === 'string') setCartMsg(r); }}>Buy now</button>
        </div>
      )}

      <Reviews productId={p._id} onSummary={setRating} />

      {zoom && imgs.length > 0 && <Lightbox images={imgs} index={active} setIndex={setActive} onClose={() => setZoom(false)} name={p.name} />}
    </div>
  );
}
