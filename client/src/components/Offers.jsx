import { Link } from 'react-router-dom';
import { bannerImage, TONES, titleParts, endsLabel } from '../banners.js';

// A link to a page on the site (starts with /) or to another website (starts with https://).
export function SmartLink({ to, children, ...rest }) {
  if (/^https?:\/\//i.test(to)) return <a href={to} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  return <Link to={to} {...rest}>{children}</Link>;
}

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

function Tile({ b }) {
  const t = TONES[b.tone] || TONES.plum;
  const img = bannerImage(b);
  const ends = endsLabel(b);
  const body = (
    <>
      <span aria-hidden="true" className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl ${t.dark ? 'bg-white/15' : 'bg-white/50'}`} />
      {img && (
        <img src={img} alt="" loading="lazy" decoding="async" className="absolute inset-y-0 right-0 h-full w-1/2 object-cover transition duration-500 group-hover:scale-105 [mask-image:linear-gradient(to_right,transparent,black_45%)]" />
      )}
      <div className={`relative flex h-full flex-col ${img ? 'max-w-[68%]' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          {b.eyebrow && <span className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-75">{b.eyebrow}</span>}
          {ends && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.dark ? 'bg-white/20' : 'bg-ink/10'}`}>{ends}</span>}
        </div>
        <h3 className={`mt-3 font-display text-2xl leading-tight sm:text-[1.7rem] ${t.em}`}><OfferTitle text={b.title} /></h3>
        {b.subtitle && <p className={`mt-2 text-sm ${t.dark ? 'text-white/80' : 'text-ink/70'}`}>{b.subtitle}</p>}
        {b.link && (
          <span className={`mt-6 inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-sm font-semibold transition group-hover:gap-3 ${t.dark ? 'bg-white text-ink' : 'bg-ink text-white'}`}>
            {b.cta || 'Shop now'} <Arrow />
          </span>
        )}
      </div>
    </>
  );
  const cls = `group relative block min-h-[12rem] overflow-hidden rounded-[1.75rem] p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7 ${t.bg} ${t.dark ? 'text-white' : 'text-ink'}`;
  return b.link ? <SmartLink to={b.link} className={cls}>{body}</SmartLink> : <div className={cls}>{body}</div>;
}

// Offer tiles shown under the big home slide.
export function OfferTiles({ banners }) {
  const list = banners.length ? banners : DEFAULT_TILES;
  return (
    <section className="mx-auto max-w-7xl px-3 pt-8 sm:px-5 sm:pt-12" aria-label="Offers">
      <div className={`grid gap-3 sm:gap-5 ${list.length === 1 ? '' : list.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {list.map((b) => <Tile key={b._id} b={b} />)}
      </div>
    </section>
  );
}
