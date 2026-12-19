import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, firstImage } from '../api.js';
import Bottle from '../components/Bottle.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Eyebrow from '../components/Eyebrow.jsx';
import Stars from '../components/Stars.jsx';
import { OfferTiles, OfferTitle, SmartLink } from '../components/Offers.jsx';
import { useBanners, bannerImage, TONES } from '../banners.js';
import { useSeo } from '../seo.js';
import { useDelivery } from '../useDelivery.js';

// To use real photos instead of the drawn scene, put them in client/public
// and add  image: '/hero-1.jpg'  to a slide below.
const defaultSlides = [
  {
    tone: 'cream', dark: true, color: '#D9A03B',
    bg: 'bg-gradient-to-br from-[#0F0A14] via-[#2A0F2C] to-[#5C1238]',
    eyebrow: 'Luxury fragrances',
    title: <>Wear something <em>unforgettable.</em></>,
    text: 'Woody, floral, citrus, amber and fresh perfumes, delivered to your door. Pay when it arrives.',
    primary: { to: '/shop', label: 'Shop fragrances', icon: 'arrow' },
    secondary: { to: '/shop?family=Woody', label: 'Explore woody' },
  },
  {
    tone: 'plum', dark: true, color: '#C98F86',
    bg: 'bg-gradient-to-br from-[#0F0A14] via-[#2C1048] to-[#52206E]',
    eyebrow: 'Personal guidance',
    title: <>Not sure which scent is <em>yours?</em></>,
    text: "Tell us what you usually wear and we'll point you to a bottle.",
    primary: { to: '/support', label: 'Ask customer care', icon: 'chat' },
    secondary: { to: '/shop', label: 'Shop all' },
    emColor: '[&_em]:!text-[#E7B4EC]',
  },
];

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Chat = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v11H9l-5 4z" /></svg>;
const Chevron = ({ dir }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={dir === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>;

// Drawn scene: bottle on a rock, with soft smoke. Swap for a photo via `image`.
function Scene({ tone, color }) {
  const smoke = tone === 'plum' ? '#F0C4F4' : '#E0B35A';
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[15rem] sm:max-w-[20rem] md:max-w-[24rem]">
      <svg viewBox="0 0 600 600" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <filter id={`blur-${tone}`}><feGaussianBlur stdDeviation="9" /></filter>
          <linearGradient id={`rock-${tone}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#54443B" /><stop offset="1" stopColor="#14100F" /></linearGradient>
        </defs>
        <g filter={`url(#blur-${tone})`} fill="none" stroke={smoke} strokeLinecap="round" opacity=".35">
          <path d="M60 520 C 160 380, 40 300, 200 220 S 420 180, 560 60" strokeWidth="46" />
          <path d="M120 560 C 300 470, 260 330, 420 300 S 560 220, 590 140" strokeWidth="30" />
        </g>
        {tone === 'plum' && (
          <g transform="translate(150 470)">
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-34" rx="16" ry="38" fill="#C46FC0" transform={`rotate(${a})`} />)}
            <circle r="8" fill="#F3D27A" />
          </g>
        )}
        <path d="M70 600 L100 505 Q135 450 230 455 Q300 432 380 452 Q475 440 510 515 L535 600 Z" fill={`url(#rock-${tone})`} />
      </svg>
      <div className="floaty absolute bottom-[20%] left-1/2 h-[62%] -translate-x-1/2">
        <Bottle color={color} rise className="h-full w-auto drop-shadow-2xl" />
      </div>
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');

function Countdown({ endsAt }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.floor((new Date(endsAt).getTime() - now) / 1000);
  if (!(left > 0)) return null;
  const parts = [['Days', left / 86400], ['Hours', (left / 3600) % 24], ['Min', (left / 60) % 60], ['Sec', left % 60]];
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-[#FF8FB3]">Offer ends in</p>
      <div className="mt-2 flex gap-2">
        {parts.map(([label, v]) => (
          <span key={label} className="min-w-[3.5rem] rounded-xl border border-gold/40 bg-black/40 px-2 py-2 text-center">
            <b className="block text-xl tabular-nums">{pad(Math.floor(v))}</b>
            <span className="text-[11px] opacity-70">{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Hero({ slides, maxOff }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const idx = i % slides.length;
  const s = slides[idx];

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((c) => (c + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [paused, slides.length]);
  const go = (d) => setI((c) => (c + d + slides.length) % slides.length);

  const primary = 'btn cta-shine bg-gradient-to-r from-[#F6D58E] to-[#D99A32] text-night hover:scale-105';
  const secondary = s.dark ? 'btn border border-white/50 text-white hover:bg-white/10' : 'btn-line';

  return (
    <section
      className="mx-auto max-w-7xl px-3 pt-3 sm:px-5 sm:pt-5"
      aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <div className={`banner relative overflow-hidden rounded-[2rem] border border-gold/25 shadow-lift transition-colors sm:rounded-[2.75rem] ${s.bg}`}>
        <span aria-hidden="true" className={`pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full blur-3xl ${s.dark ? 'bg-white/10' : 'bg-white/60'}`} />
        <span aria-hidden="true" className={`pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full blur-3xl ${s.dark ? 'bg-gold/20' : 'bg-gold/25'}`} />
        {s.image && (
          <img src={s.image} alt="" className="hidden object-cover md:absolute md:inset-y-0 md:right-0 md:block md:h-full md:w-[55%] [mask-image:linear-gradient(to_right,transparent,black_30%)]" />
        )}
        {maxOff > 0 && (
          <Link to="/shop" className="deal-seal absolute right-4 top-4 z-10 flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[#E11D5B] text-center leading-none text-white sm:right-8 sm:top-8 sm:h-24 sm:w-24">
            <span className="text-xs">Up to</span>
            <b className="text-2xl sm:text-3xl">{maxOff}%</b>
            <span className="text-xs">off</span>
          </Link>
        )}
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-6 pb-8 pt-8 md:min-h-[26rem] md:grid-cols-2 md:px-10 md:py-10">
          <div key={`t${i}`} className={`fade-in ${s.dark ? 'text-white' : 'text-ink'}`}>
            <Eyebrow className="max-w-sm">{s.eyebrow}</Eyebrow>
            <h1 className={`mt-5 font-display text-[2.3rem] leading-[1.05] sm:text-5xl md:text-6xl ${s.emColor || ''}`}>{s.title}</h1>
            {s.text && <p className={`mt-5 max-w-md text-base sm:text-lg ${s.dark ? 'text-white/85' : 'text-ink/70'}`}>{s.text}</p>}
            {s.endsAt && <Countdown endsAt={s.endsAt} />}
            <div className="mt-8 flex flex-wrap gap-3">
              <SmartLink to={s.primary.to} className={primary}>
                {s.primary.icon === 'chat' && <Chat />}{s.primary.label}{s.primary.icon === 'arrow' && <Arrow />}
              </SmartLink>
              {s.secondary && <SmartLink to={s.secondary.to} className={secondary}>{s.secondary.label}<Chevron dir="r" /></SmartLink>}
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-5">
              <span className="font-display text-xl">{pad(idx + 1)} <span className="opacity-50">— {pad(slides.length)}</span></span>
              <span className={`relative block h-0.5 w-14 overflow-hidden rounded-full sm:w-28 ${s.dark ? 'bg-white/25' : 'bg-ink/15'}`}>
                <span className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${s.dark ? 'bg-white' : 'bg-ink'}`} style={{ width: `${((idx + 1) / slides.length) * 100}%` }} />
              </span>
              {[['l', -1, 'Previous slide'], ['r', 1, 'Next slide']].map(([d, n, label]) => (
                <button key={d} onClick={() => go(n)} aria-label={label}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition ${s.dark ? 'border-white/40 hover:bg-white/15' : 'border-ink/20 bg-white/50 hover:bg-white'}`}>
                  <Chevron dir={d} />
                </button>
              ))}
            </div>
          </div>
          {!s.image && <div key={`s${i}`} className="fade-in"><Scene tone={s.tone} color={s.color} /></div>}
        </div>
      </div>
    </section>
  );
}

const perks = [
  { title: 'Pay on delivery', text: 'Pay when it reaches your door.', icon: <><path d="M2 6h11v9H2z" /><path d="M13 9h4l3 3v3h-7z" /><circle cx="6" cy="17" r="1.8" /><circle cx="16.5" cy="17" r="1.8" /></> },
  { title: 'Carefully packed', text: 'Safe, secure wrapping.', icon: <><path d="M12 3l8 4v10l-8 4-8-4V7z" /><path d="M4 7l8 4 8-4M12 11v10" /></> },
  { title: 'Track every order', text: 'From confirmed to delivered.', icon: <><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></> },
  { title: 'Real support', text: 'Replies inside your ticket.', icon: <><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></> },
];

function TrustBar() {
  const d = useDelivery();
  const list = perks.map((p, i) => (i === 0 && d.loaded ? { ...p, text: d.fee ? `Delivery ${money(d.fee)} per order.` : 'Free delivery on every order.' } : p));
  return (
    <section className="mx-auto max-w-7xl px-3 pt-3 sm:px-5 sm:pt-4" aria-label="Why shop with FD Scents">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {list.map((p) => (
          <div key={p.title} className="flex items-center gap-3 rounded-2xl border border-gold/15 bg-white/5 px-3 py-3 sm:px-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p.icon}</svg>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{p.title}</span>
              <span className="block truncate text-xs text-ink/55">{p.text}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

const families = [
  { name: 'Woody', note: 'Cedar, vetiver, smoke', dot: '#A8703A', tint: 'from-[#F1DFC9]' },
  { name: 'Floral', note: 'Peony, rose, iris', dot: '#D9668F', tint: 'from-[#F6DCE4]' },
  { name: 'Citrus', note: 'Neroli, lemon, salt', dot: '#E3C03C', tint: 'from-[#F6EDC4]' },
  { name: 'Amber', note: 'Saffron, oud, resin', dot: '#D9822B', tint: 'from-[#F5D9B8]' },
  { name: 'Fresh', note: 'Fig leaf, tea, musk', dot: '#5FB58C', tint: 'from-[#D6EDE0]' },
];

// Offers added in Admin > Banners & offers: big slides go first in the home slider, tiles sit right under it.
function useOfferSlides(banners) {
  return banners.filter((b) => b.placement === 'hero').map((b) => {
    const t = TONES[b.tone] || TONES.plum;
    return {
      tone: b.tone, dark: t.dark, color: t.color, bg: t.bg, emColor: t.em,
      eyebrow: b.eyebrow || 'Special offer',
      title: <OfferTitle text={b.title} />,
      text: b.subtitle,
      primary: { to: b.link || '/shop', label: b.cta || 'Shop now', icon: 'arrow' },
      image: bannerImage(b),
      endsAt: b.endsAt,
    };
  });
}

function SectionHead({ eyebrow, children, to, cta = 'See all' }) {
  return (
    <>
      <Eyebrow className="text-ink">{eyebrow}</Eyebrow>
      <div className="mt-3 flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl">{children}</h2>
        {to && <Link to={to} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink/15 bg-white/70 px-4 py-2 text-sm font-medium transition hover:bg-white">{cta} <Arrow /></Link>}
      </div>
    </>
  );
}

export default function Home() {
  useSeo({ path: '/' });
  const banners = useBanners();
  const slides = [...useOfferSlides(banners), ...defaultSlides];
  const tiles = banners.filter((b) => b.placement === 'tile');
  const [all, setAll] = useState([]);
  const [reviews, setReviews] = useState([]);
  useEffect(() => {
    api('/products').then(setAll).catch(() => {});
    api('/products/reviews/latest').then(setReviews).catch(() => {});
  }, []);
  const deals = all.filter((p) => p.oldPrice > p.price && p.stock > 0).slice(0, 6);

  const maxOff = Math.max(0, ...all.filter((p) => p.oldPrice > p.price && p.stock > 0).map((p) => Math.round((1 - p.price / p.oldPrice) * 100)));

  const live = all.filter((p) => p.stock > 0 && !p.isBundle);
  const bundles = all.filter((p) => p.isBundle && p.stock > 0).slice(0, 3);
  const lineup = all.filter((p) => !p.isBundle).sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 4);
  const day = live.filter((p) => ['Citrus', 'Fresh', 'Floral'].includes(p.family)).slice(0, 2);
  const night = live.filter((p) => ['Woody', 'Amber'].includes(p.family)).slice(0, 2);
  const votes = all.reduce((n, p) => n + (p.ratingCount || 0), 0);
  const avg = votes ? (all.reduce((n, p) => n + (p.ratingAvg || 0) * (p.ratingCount || 0), 0) / votes).toFixed(1) : 0;

  return (
    <div className="nav-dark bg-[#0B0710] pb-6 text-ink">
      <Hero slides={slides} maxOff={maxOff} />
      <TrustBar />
      <OfferTiles banners={tiles} />

      {lineup.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading eyebrow="The Collection" sub="A fragrance for every hour of the day, and every version of you.">Signature <em>scents</em></Heading>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lineup.map((p) => {
              const off = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
              return (
                <Link key={p._id} to={`/product/${p._id}`} className="group flex flex-col overflow-hidden rounded-3xl border border-gold/15 bg-[#140E1B] transition duration-500 hover:-translate-y-1.5 hover:border-gold/60 hover:shadow-[0_20px_50px_-20px_rgba(232,182,90,.45)]">
                  <div className="relative aspect-[4/5] overflow-hidden" style={{ background: `linear-gradient(160deg, ${p.color}66, #0B0710)` }}>
                    {firstImage(p) ? <img src={firstImage(p)} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" /> : <div className="flex h-full items-center justify-center p-8"><Bottle color={p.color} className="h-full transition duration-500 group-hover:scale-105" /></div>}
                    {(off > 0 || p.featured) && <span className="absolute left-3 top-3 rounded-full bg-[#E11D5B] px-3 py-1 text-[11px] font-semibold text-white">{off > 0 ? `${off}% OFF` : 'Featured'}</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[11px] uppercase tracking-[0.22em] text-gold">{p.family}</span>
                    <h3 className="mt-1 font-display text-2xl">{p.name}</h3>
                    <dl className="mt-3 space-y-1 text-xs text-ink/60">
                      {[['Top', p.top], ['Heart', p.heart], ['Base', p.base]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-10 shrink-0 font-semibold text-ink/80">{k}</dt><dd className="line-clamp-1">{v}</dd></div>)}
                    </dl>
                    <p className="mt-auto flex items-baseline gap-2 pt-4"><b className="text-lg">{money(p.price)}</b>{off > 0 && <s className="text-sm text-ink/40">{money(p.oldPrice)}</s>}</p>
                    <span className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-gold transition-all group-hover:gap-3">Discover <Arrow /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {bundles.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading eyebrow="Bundle packs" sub="Buy more perfumes together and pay less than the single prices.">Better <em>together</em></Heading>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {bundles.map((p) => {
              const off = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
              return (
                <Link key={p._id} to={`/product/${p._id}`} className="group flex flex-col overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-b from-[#241530] to-[#0B0710] transition duration-500 hover:-translate-y-1.5 hover:border-gold hover:shadow-[0_20px_50px_-20px_rgba(232,182,90,.5)]">
                  <div className="relative aspect-[16/10] overflow-hidden" style={{ background: `linear-gradient(160deg, ${p.color}66, #0B0710)` }}>
                    {firstImage(p) ? <img src={firstImage(p)} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" /> : <div className="flex h-full items-center justify-center p-6"><Bottle color={p.color} className="h-full" /></div>}
                    <span className="absolute left-3 top-3 rounded-full bg-gold px-3 py-1 text-[11px] font-semibold text-night">{p.bundleItems.length} perfumes</span>
                    {off > 0 && <span className="deal-seal absolute right-3 top-3 rounded-full bg-[#E11D5B] px-3 py-1 text-[11px] font-semibold text-white">Save {off}%</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-2xl">{p.name}</h3>
                    <ul className="mt-3 space-y-1 text-sm text-ink/70">{p.bundleItems.map((b) => <li key={b.product} className="flex gap-2"><span className="text-gold">◆</span>{b.name}</li>)}</ul>
                    <p className="mt-auto flex items-baseline gap-2 pt-4"><b className="text-xl">{money(p.price)}</b>{off > 0 && <s className="text-sm text-ink/40">{money(p.oldPrice)}</s>}</p>
                    <span className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-gold transition-all group-hover:gap-3">Get the pack <Arrow /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {day.length + night.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading eyebrow="Your scent wardrobe" sub="Start with when you will wear it.">Two for the day. <em>Two for after dark.</em></Heading>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[['By day', 'Light, bright, effortless.', day], ['After dark', 'Warm, bold, unforgettable.', night]].filter(([, , list]) => list.length).map(([tag, line, list]) => (
              <div key={tag} className="rounded-3xl border border-gold/15 bg-gradient-to-b from-[#1B1222] to-[#0B0710] p-5 sm:p-7">
                <p className="text-[11px] uppercase tracking-[0.25em] text-gold">{tag}</p>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl">{line}</h3>
                <div className="mt-5 space-y-3">
                  {list.map((p) => (
                    <Link key={p._id} to={`/product/${p._id}`} className="group flex items-center gap-4 rounded-2xl border border-white/5 bg-white/5 p-3 transition hover:border-gold/50 hover:bg-white/10">
                      <span className="h-20 w-20 shrink-0 overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, ${p.color}66, #0B0710)` }}>
                        {firstImage(p) ? <img src={firstImage(p)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <Bottle color={p.color} className="h-full p-2" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] uppercase tracking-widest text-ink/50">{p.family}</span>
                        <span className="block truncate font-display text-xl">{p.name}</span>
                        <span className="text-sm"><b>{money(p.price)}</b>{p.oldPrice > p.price && <s className="ml-2 text-xs text-ink/40">{money(p.oldPrice)}</s>}</span>
                      </span>
                      <span className="hidden text-sm text-gold sm:block">Discover →</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center"><Link to="/shop" className="text-sm font-medium text-gold hover:underline">Can't decide? Explore all fragrances →</Link></p>
        </section>
      )}

      {deals.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading eyebrow="On sale now" sub="Limited-time prices on selected fragrances.">Special <em>prices</em></Heading>
          <div className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-5">
            {deals.map((p) => <ProductCard key={p._id} p={p} wide />)}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-5xl px-3 pt-16 sm:px-5 sm:pt-24">
        <Heading eyebrow="The ritual" sub="Three small habits that turn a scent into a signature.">Perfume isn't sprayed. <em>It's placed.</em></Heading>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[['01', 'Where', 'Pulse points', 'Behind the ears, base of the neck and inner wrists. Body heat lifts the notes.'],
            ['02', 'How', 'Two sprays, never rub', 'Hold the bottle about 15 cm away. Rubbing your wrists breaks the top notes.'],
            ['03', 'When', 'Let it unfold', 'Top notes greet you, the heart opens within the hour and the base stays all evening.']].map(([n, k, t, d]) => (
            <div key={n} className="rounded-3xl border border-gold/15 bg-white/[0.03] p-6 transition duration-300 hover:-translate-y-1 hover:border-gold/50">
              <span className="font-display text-5xl text-gold/40">{n}</span>
              <p className="mt-3 text-[11px] uppercase tracking-[0.25em] text-gold">{k}</p>
              <h3 className="mt-1 font-display text-2xl">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">{d}</p>
            </div>
          ))}
        </div>
        <blockquote className="mx-auto mt-14 max-w-2xl border-y border-gold/25 py-8 text-center font-display text-2xl italic text-ink/90 sm:text-3xl">A perfume is a piece of clothing no one sees, but everyone remembers.</blockquote>
      </section>

      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading eyebrow="From our community" sub={avg > 0 ? `Rated ${avg} out of 5 from ${votes} customer reviews.` : undefined}>Our customers <em>love us</em></Heading>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.slice(0, 6).map((r) => (
              <Link key={r._id} to={`/product/${r.product._id}`} className="flex flex-col rounded-3xl border border-gold/15 bg-[#140E1B] p-6 transition duration-300 hover:-translate-y-1 hover:border-gold/50">
                <Stars value={r.rating} size={18} />
                <p className="mt-4 line-clamp-5 flex-1 text-[15px] leading-relaxed text-ink/80">“{r.comment}”</p>
                <p className="mt-5 text-sm"><b className="font-semibold">{r.name}</b>{r.verified && <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold text-gold">Verified buyer</span>}</p>
                <p className="text-xs text-ink/50">on {r.product.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Heading({ eyebrow, sub, children }) {
  return (
    <div className="text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-gold">◆ {eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl sm:text-4xl md:text-5xl [&_em]:text-gold">{children}</h2>
      {sub && <p className="mx-auto mt-3 max-w-xl text-sm text-ink/60 sm:text-base">{sub}</p>}
    </div>
  );
}
