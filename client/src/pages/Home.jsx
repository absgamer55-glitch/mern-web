import { useProducts } from '../useProducts.js';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, firstImage } from '../api.js';
import Badges from '../components/Badges.jsx';
import Bottle from '../components/Bottle.jsx';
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
    title: <>Wear something unforgettable.</>,
    text: 'Woody, floral, citrus, amber and fresh perfumes, delivered to your door. Pay when it arrives.',
    primary: { to: '/shop', label: 'Shop fragrances', icon: 'arrow' },
    secondary: { to: '/shop?family=Woody', label: 'Explore woody' },
  },
  {
    tone: 'plum', dark: true, color: '#C98F86',
    bg: 'bg-gradient-to-br from-[#0F0A14] via-[#2C1048] to-[#52206E]',
    eyebrow: 'Personal guidance',
    title: <>Not sure which scent is yours?</>,
    text: "Tell us what you usually wear and we'll point you to a bottle.",
    primary: { to: '/support', label: 'Ask customer care', icon: 'chat' },
    secondary: { to: '/shop', label: 'Shop all' },
    emColor: '[&_em]:!text-[#E7B4EC]',
  },
];

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Chat = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v11H9l-5 4z" /></svg>;

// Drawn bottle. Add `image` to a slide to use a photo instead.
function Scene({ color }) {
  return <div className="mx-auto flex h-64 justify-center md:h-96"><Bottle color={color} rise className="h-full w-auto drop-shadow-2xl" /></div>;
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

function Hero({ slides }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const idx = i % slides.length;
  const s = slides[idx];

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((c) => (c + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  const primary = 'btn bg-gold text-night';
  const secondary = s.dark ? 'btn border border-white/50 text-white hover:bg-white/10' : 'btn-line';

  return (
    <section
      className="w-full"
      aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <div className={`banner relative overflow-hidden border-b border-gold/25 transition-colors ${s.bg}`}>
        {s.image && (
          <img src={s.image} alt="" fetchpriority="high" decoding="async" className="hidden object-cover md:absolute md:inset-y-0 md:right-0 md:block md:h-full md:w-[55%] [mask-image:linear-gradient(to_right,transparent,black_30%)]" />
        )}
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-6 pb-8 pt-8 md:min-h-[26rem] md:grid-cols-2 md:px-10 md:py-10">
          <div key={`t${i}`} className={`fade-in ${s.dark ? 'text-white' : 'text-ink'}`}>
            <h1 className={`mt-5 font-display text-[2.3rem] leading-[1.05] sm:text-5xl md:text-6xl ${s.emColor || ''}`}>{s.title}</h1>
            {s.text && <p className={`mt-5 max-w-md text-base sm:text-lg ${s.dark ? 'text-white/85' : 'text-ink/70'}`}>{s.text}</p>}
            {s.endsAt && <Countdown endsAt={s.endsAt} />}
            <div className="mt-8 flex flex-wrap gap-3">
              <SmartLink to={s.primary.to} className={primary}>
                {s.primary.icon === 'chat' && <Chat />}{s.primary.label}{s.primary.icon === 'arrow' && <Arrow />}
              </SmartLink>
              {s.secondary && <SmartLink to={s.secondary.to} className={secondary}>{s.secondary.label}</SmartLink>}
            </div>
            <div className="mt-6 flex gap-1">
              {slides.map((_, n) => (
                <button key={n} onClick={() => setI(n)} aria-label={`Show slide ${n + 1}`} aria-current={n === idx} className="p-2">
                  <span className={`block h-2 rounded-full ${n === idx ? 'w-6 bg-current' : 'w-2 bg-current opacity-40'}`} />
                </button>
              ))}
            </div>
          </div>
          {!s.image && <div key={`s${i}`} className="fade-in"><Scene color={s.color} /></div>}
        </div>
      </div>
    </section>
  );
}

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

export default function Home() {
  useSeo({ path: '/' });
  const banners = useBanners();
  const slides = [...useOfferSlides(banners), ...defaultSlides];
  const tiles = banners.filter((b) => b.placement === 'tile');
  const all = useProducts();
  const [reviews, setReviews] = useState([]);
  useEffect(() => {
    api('/products/reviews/latest').then(setReviews).catch(() => {});
  }, []);


  const lineup = all.filter((p) => !p.isBundle).sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 8);
  const bundles = all.filter((p) => p.isBundle && p.stock > 0).slice(0, 3);
  const votes = all.reduce((n, p) => n + (p.ratingCount || 0), 0);
  const avg = votes ? (all.reduce((n, p) => n + (p.ratingAvg || 0) * (p.ratingCount || 0), 0) / votes).toFixed(1) : 0;

  return (
    <div className="nav-dark bg-[#0B0710] pb-6 text-ink">
      <Hero slides={slides} />
      <OfferTiles banners={tiles} />

      {lineup.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading sub="A fragrance for every hour of the day, and every version of you.">Signature scents</Heading>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lineup.map((p) => {
              const off = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
              return (
                <Link key={p._id} to={`/product/${p._id}`} className="group flex flex-col overflow-hidden rounded-3xl border border-gold/15 bg-[#140E1B] transition duration-500 hover:border-gold/60 hover:shadow-[0_20px_50px_-20px_rgba(232,182,90,.45)]">
                  <div className="relative aspect-[4/5] overflow-hidden" style={{ background: `linear-gradient(160deg, ${p.color}66, #0B0710)` }}>
                    {firstImage(p) ? <img src={firstImage(p)} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700" /> : <div className="flex h-full items-center justify-center p-8"><Bottle color={p.color} className="h-full transition duration-500" /></div>}
                    {(off > 0 || p.featured) && <span className="absolute left-3 top-3 rounded-full bg-[#E11D5B] px-3 py-1 text-[11px] font-semibold text-white">{off > 0 ? `${off}% OFF` : 'Featured'}</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[11px] uppercase tracking-[0.22em] text-gold">{p.family}</span>
                    <h3 className="mt-1 font-display text-2xl">{p.name}</h3>
                    <Badges p={p} className="mt-2" />
                    <p className="mt-auto flex items-baseline gap-2 pt-4"><b className="text-lg">{money(p.price)}</b>{off > 0 && <s className="text-sm text-ink/40">{money(p.oldPrice)}</s>}</p>
                    </div>
                </Link>
              );
            })}
          </div>
          <p className="mt-8 text-center"><Link to="/shop" className="btn bg-gold text-night">Shop all fragrances <Arrow /></Link></p>
        </section>
      )}


      {bundles.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading sub="Buy more perfumes together and pay less than the single prices.">Better together</Heading>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {bundles.map((p) => {
              const off = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
              return (
                <Link key={p._id} to={`/product/${p._id}`} className="group flex flex-col overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-b from-[#241530] to-[#0B0710] transition duration-500 hover:border-gold hover:shadow-[0_20px_50px_-20px_rgba(232,182,90,.5)]">
                  <div className="relative aspect-[16/10] overflow-hidden" style={{ background: `linear-gradient(160deg, ${p.color}66, #0B0710)` }}>
                    {firstImage(p) ? <img src={firstImage(p)} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700" /> : <div className="flex h-full items-center justify-center p-6"><Bottle color={p.color} className="h-full" /></div>}
                    <span className="absolute left-3 top-3 rounded-full bg-gold px-3 py-1 text-[11px] font-semibold text-night">{p.bundleItems.length} perfumes</span>
                    {off > 0 && <span className="absolute right-3 top-3 rounded-full bg-[#E11D5B] px-3 py-1 text-[11px] font-semibold text-white">Save {off}%</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-2xl">{p.name}</h3>
                    <ul className="mt-3 space-y-1 text-sm text-ink/80">{p.bundleItems.map((b) => <li key={b.product} className="flex gap-2"><span className="text-gold">◆</span>{b.name}</li>)}</ul>
                    <p className="mt-auto flex items-baseline gap-2 pt-4"><b className="text-xl">{money(p.price)}</b>{off > 0 && <s className="text-sm text-ink/50">{money(p.oldPrice)}</s>}</p>
                    </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-16 sm:px-5 sm:pt-24">
          <Heading sub={avg > 0 ? `Rated ${avg} out of 5 from ${votes} customer reviews.` : undefined}>Our customers love us</Heading>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.slice(0, 6).map((r) => (
              <Link key={r._id} to={`/product/${r.product._id}`} className="flex flex-col rounded-3xl border border-gold/15 bg-[#140E1B] p-6 transition duration-300 hover:border-gold/50">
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

function Heading({ sub, children }) {
  return (
    <div className="text-center">
      <h2 className="mt-3 font-display text-3xl sm:text-4xl md:text-5xl [&_em]:text-gold">{children}</h2>
      {sub && <p className="mx-auto mt-3 max-w-xl text-sm text-ink/60 sm:text-base">{sub}</p>}
    </div>
  );
}
