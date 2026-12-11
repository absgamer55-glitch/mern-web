import { forwardRef, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { bannerImage, TONES, titleParts, endsLabel } from '../banners.js';

// A link to a page on the site (starts with /) or to another website (starts with https://).
export const SmartLink = forwardRef(function SmartLink({ to, children, ...rest }, ref) {
  if (/^https?:\/\//i.test(to)) return <a ref={ref} href={to} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  return <Link ref={ref} to={to} {...rest}>{children}</Link>;
});

// The title with *starred* words in italics.
export function OfferTitle({ text }) {
  return titleParts(text).map((p, i) => (p.em ? <em key={i}>{p.t}</em> : <span key={i}>{p.t}</span>));
}

const Arrow = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

// Shown on the home page until you add your own tiles in Admin > Banners & offers.
// These are not discounts, only helpful shortcuts, so nothing here promises a price.
export const DEFAULT_TILES = [
  { _id: 'd1', tone: 'dark', eyebrow: 'Easy checkout', title: 'Order now, *pay on delivery*', subtitle: 'Pay when your parcel reaches your door.', cta: 'Start shopping', link: '/shop' },
  { _id: 'd2', tone: 'gold', eyebrow: 'Need help choosing?', title: 'Not sure which scent is *yours?*', subtitle: 'Tell customer care what you usually wear.', cta: 'Ask customer care', link: '/support' },
  { _id: 'd3', tone: 'plum', eyebrow: 'Gifting', title: 'A bottle they will *remember*', subtitle: 'Browse the full collection of luxury fragrances.', cta: 'Browse the collection', link: '/shop' },
];

// True once the element scrolls into view (used to play the entrance animation once).
function useInView() {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
}

function Tile({ b, i = 0 }) {
  const [ref, seen] = useInView();
  const t = TONES[b.tone] || TONES.plum;
  const img = bannerImage(b);
  const ends = endsLabel(b);
  const body = (
    <>
      <span aria-hidden="true" className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl blob-drift ${t.dark ? 'bg-white/15' : 'bg-white/50'}`} />
      {img && (
        <img src={img} alt="" loading="lazy" decoding="async" className="kenburns absolute inset-y-0 right-0 h-full w-1/2 object-cover [mask-image:linear-gradient(to_right,transparent,black_45%)]" />
      )}
      <div className={`relative flex h-full flex-col ${img ? 'max-w-[68%]' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          {b.eyebrow && <span className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-75">{b.eyebrow}</span>}
          {ends && <span className={`pulse-soft rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.dark ? 'bg-white/20' : 'bg-ink/10'}`}>{ends}</span>}
        </div>
        <h3 className={`mt-3 font-display text-2xl leading-tight sm:text-[1.7rem] ${t.em}`}><OfferTitle text={b.title} /></h3>
        {b.subtitle && <p className={`mt-2 text-sm ${t.dark ? 'text-white/80' : 'text-ink/70'}`}>{b.subtitle}</p>}
        {b.link && (
          <span className={`mt-6 inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-sm font-semibold transition group-hover:gap-3 ${t.dark ? 'bg-white text-ink' : 'bg-ink text-white'}`}>
            {b.cta || 'Shop now'} <span className="nudge inline-flex"><Arrow /></span>
          </span>
        )}
      </div>
    </>
  );
  const cls = `reveal ${seen ? 'in' : ''} shine group relative block min-h-[12rem] overflow-hidden rounded-none p-6 hover:brightness-105 sm:p-8 lg:px-10 ${t.bg} ${t.dark ? 'text-white' : 'text-ink'}`;
  const style = { transitionDelay: seen ? `${i * 120}ms` : '0ms', '--shine-delay': `${i * 1.2}s` };
  return b.link ? <SmartLink to={b.link} className={cls} style={style} ref={ref}>{body}</SmartLink> : <div className={cls} style={style} ref={ref}>{body}</div>;
}

// Offer tiles shown under the big home slide.
export function OfferTiles({ banners }) {
  const list = banners.length ? banners : DEFAULT_TILES;
  return (
    <section className="w-full pt-8 sm:pt-12" aria-label="Offers">
      <div className={`grid gap-[3px] ${list.length === 1 ? '' : list.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {list.map((b, i) => <Tile key={b._id} b={b} i={i} />)}
      </div>
    </section>
  );
}
