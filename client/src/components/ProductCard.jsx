import { useState } from 'react';
import { Link } from 'react-router-dom';
import Badges from './Badges.jsx';
import Bottle from './Bottle.jsx';
import { money, firstImage } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { useFavs } from '../context/FavContext.jsx';

// `wide` = bigger photo (less padding, taller picture). Used on the home page.
export default function ProductCard({ p, wide = false }) {
  const { add } = useCart();
  const { has, toggle } = useFavs();
  const [added, setAdded] = useState(false);
  const fav = has(p._id);
  const soldOut = p.stock === 0;
  const sale = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

  const quickAdd = async () => {
    const r = await add(p, 1);
    if (r === true) { setAdded(true); setTimeout(() => setAdded(false), 1400); }
  };

  return (
    <div className={`group rounded-[1.75rem] border border-ink/5 bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift ${wide ? 'p-1 sm:p-1.5' : 'p-2 sm:p-3'}`}>
      <div className="relative">
        <Link to={`/product/${p._id}`} className="block" aria-label={p.name}>
          <div
            className={`flex ${wide ? 'aspect-[4/5]' : 'aspect-square'} items-center justify-center overflow-hidden rounded-[1.25rem] ${firstImage(p) ? '' : 'p-4 sm:p-8'}`}
            style={{ background: `linear-gradient(160deg, ${p.color}55, ${p.color}18)` }}
          >
            {firstImage(p)
              ? <img src={firstImage(p)} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              : <Bottle color={p.color} className="h-full transition duration-500 group-hover:scale-105" />}
          </div>
        </Link>
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
          {sale > 0 && <span className="rounded-full bg-gradient-to-r from-[#D9A03B] to-[#B8791F] px-2.5 py-1 text-[11px] font-semibold text-white shadow">-{sale}%</span>}
          {p.isBundle && <span className="rounded-full bg-[#E11D5B] px-2.5 py-1 text-[11px] font-semibold text-white">Bundle pack</span>}
          {soldOut && <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-white">Sold out</span>}
        </div>
        <button
          onClick={() => toggle(p._id)} aria-pressed={fav} aria-label={fav ? `Remove ${p.name} from saved` : `Save ${p.name}`}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 shadow-sm backdrop-blur transition hover:scale-110 hover:bg-white sm:right-3 sm:top-3 sm:h-9 sm:w-9"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={fav ? '#B03A55' : 'none'} stroke={fav ? '#B03A55' : '#14100F'} strokeWidth="1.8">
            <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
          </svg>
        </button>
      </div>

      <div className={`mt-3 flex items-end justify-between gap-2 pb-1 sm:mt-4 sm:gap-3 ${wide ? 'px-2 sm:px-3' : 'px-1'}`}>
        <Link to={`/product/${p._id}`} className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/45 sm:text-[11px]">{p.isBundle ? 'Bundle' : p.family}</span>
          <h3 className="mt-0.5 truncate font-display text-base leading-tight sm:text-xl">{p.name}</h3>
          {p.isBundle && p.bundleItems?.length > 0 && <p className="mt-0.5 truncate text-xs text-ink/55">{p.bundleItems.map((b) => b.name).join(' + ')}</p>}
          <Badges p={p} className="mt-1.5" />
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-sm">
            <b className="font-semibold">{money(p.price)}</b>
            {sale > 0 && <s className="text-xs text-ink/40">{money(p.oldPrice)}</s>}
            <span className="text-xs text-ink/50">{p.size} ml{p.ratingCount > 0 ? ` · ★ ${p.ratingAvg}` : ''}</span>
          </p>
        </Link>
        <button
          disabled={soldOut} onClick={quickAdd} aria-label={`Add ${p.name} to cart`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white shadow-md transition hover:bg-plum enabled:hover:scale-105 disabled:opacity-40 sm:h-11 sm:w-11"
        >
          {added ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12l5 5 9-10" /></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 016 0v2" /></svg>
          )}
        </button>
      </div>
    </div>
  );
}
