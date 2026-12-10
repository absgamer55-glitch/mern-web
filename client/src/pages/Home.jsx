import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Bottle from '../components/Bottle.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Eyebrow from '../components/Eyebrow.jsx';
import Stars from '../components/Stars.jsx';
import { OfferTiles, OfferTitle, SmartLink } from '../components/Offers.jsx';
import { useBanners, bannerImage, TONES } from '../banners.js';
import { useSeo } from '../seo.js';

// To use real photos instead of the drawn scene, put them in client/public
// and add  image: '/hero-1.jpg'  to a slide below.
const defaultSlides = [
  {
    tone: 'cream', dark: false, color: '#D9A03B',
    bg: 'bg-gradient-to-br from-[#FBEFE4] via-[#F5DFCB] to-[#E9C9A8]',
    eyebrow: 'Luxury fragrances',
    title: <>Scent, poured <em>slowly.</em></>,
    text: 'Small-batch perfumes made from a short list of honest ingredients. Each bottle is filled by hand.',
    primary: { to: '/shop', label: 'Shop fragrances', icon: 'arrow' },
    secondary: { to: '/shop?family=Woody', label: 'Explore woody', light: true },
  },
  {
    tone: 'plum', dark: true, color: '#C98F86',
    bg: 'bg-gradient-to-br from-[#240A28] via-[#5A1D60] to-[#C58BCB]',
    eyebrow: 'FTD experience',
    title: <>Not sure which scent is <em>yours?</em></>,
    text: "Tell us what you usually wear and we'll point you to a bottle.",
    primary: { to: '/support', label: 'Ask customer care', icon: 'chat' },
    secondary: { to: '/shop', label: 'Shop all' },
    emColor: '[&_em]:!text-[#E7B4EC]',
  },
  {
    tone: 'dark', dark: true, color: '#E0B35A',
    bg: 'bg-gradient-to-br from-[#14100F] via-[#2B1E15] to-[#5C4025]',
    eyebrow: 'Small batch',
    title: <>Made by hand, <em>bottle by bottle.</em></>,
    text: 'A short list of honest ingredients and nothing hurried.',
    primary: { to: '/shop', label: 'See the collection', icon: 'arrow' },
    emColor: '[&_em]:!text-gold',
  },
];

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Chat = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v11H9l-5 4z" /></svg>;
const Chevron = ({ dir }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={dir === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>;

// Drawn scene: bottle on a rock, with soft smoke. Swap for a photo via `image`.
function Scene({ tone, color }) {
  const smoke = tone === 'cream' || tone === 'gold' ? '#2A2220' : tone === 'plum' ? '#F0C4F4' : '#E0B35A';
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[17rem] sm:max-w-[24rem] md:max-w-[30rem]">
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
  const go = (d) => setI((c) => (c + d + slides.length) % slides.length);

  const primary = s.dark ? 'btn bg-white text-ink hover:bg-gold' : 'btn-dark';
  const secondary = s.dark ? 'btn border border-white/50 text-white hover:bg-white/10' : 'btn-line';

  return (
    <section
      className="mx-auto max-w-7xl px-3 pt-3 sm:px-5 sm:pt-5"
      aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <div className={`relative overflow-hidden rounded-[2rem] shadow-lift transition-colors sm:rounded-[2.75rem] ${s.bg}`}>
        <span aria-hidden="true" className={`pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full blur-3xl ${s.dark ? 'bg-white/10' : 'bg-white/60'}`} />
        <span aria-hidden="true" className={`pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full blur-3xl ${s.dark ? 'bg-gold/20' : 'bg-gold/25'}`} />
        {s.image && (
          <img src={s.image} alt="" className="hidden object-cover md:absolute md:inset-y-0 md:right-0 md:block md:h-full md:w-[55%] [mask-image:linear-gradient(to_right,transparent,black_30%)]" />
        )}
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-6 pb-10 pt-10 md:min-h-[34rem] md:grid-cols-2 md:px-10 md:py-16">
          <div key={`t${i}`} className={`fade-in ${s.dark ? 'text-white' : 'text-ink'}`}>
            <Eyebrow className="max-w-sm">{s.eyebrow}</Eyebrow>
            <h1 className={`mt-5 font-display text-[2.6rem] leading-[1.02] sm:text-6xl md:text-7xl ${s.emColor || ''}`}>{s.title}</h1>
            {s.text && <p className={`mt-5 max-w-md text-base sm:text-lg ${s.dark ? 'text-white/85' : 'text-ink/70'}`}>{s.text}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <SmartLink to={s.primary.to} className={primary}>
                {s.primary.icon === 'chat' && <Chat />}{s.primary.label}{s.primary.icon === 'arrow' && <Arrow />}
              </SmartLink>
              {s.secondary && <SmartLink to={s.secondary.to} className={secondary}>{s.secondary.label}<Chevron dir="r" /></SmartLink>}
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-5">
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
  { title: 'Hand filled', text: 'One bottle at a time.', icon: <><path d="M12 3l8 4v10l-8 4-8-4V7z" /><path d="M4 7l8 4 8-4M12 11v10" /></> },
  { title: 'Track every order', text: 'From confirmed to delivered.', icon: <><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></> },
  { title: 'Real support', text: 'Replies inside your ticket.', icon: <><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></> },
];

function TrustBar() {
  return (
    <section className="mx-auto max-w-7xl px-3 pt-4 sm:px-5 sm:pt-6" aria-label="Why shop with FTD">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {perks.map((p) => (
          <div key={p.title} className="flex items-center gap-3 rounded-2xl border border-ink/5 bg-white/80 px-3 py-3 shadow-sm sm:px-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-glass text-resin">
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
    };
  });
}

function SectionHead({ eyebrow, children, to, cta = 'See all' }) {
  return (
    <>
      <Eyebrow className="text-ink">{eyebrow}</Eyebrow>
      <div className="mt-3 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl sm:text-4xl md:text-5xl">{children}</h2>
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
  const featured = (all.filter((p) => p.featured).length ? all.filter((p) => p.featured) : all).slice(0, 3);
  const deals = all.filter((p) => p.oldPrice > p.price && p.stock > 0).slice(0, 4);

  return (
    <>
      <Hero slides={slides} />
      <TrustBar />
      <OfferTiles banners={tiles} />

      {deals.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-14 sm:px-5 sm:pt-20">
          <SectionHead eyebrow="On sale now" to="/shop">Special <em>prices</em></SectionHead>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 lg:grid-cols-4">
            {deals.map((p) => <ProductCard key={p._id} p={p} />)}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-3 pt-14 sm:px-5 sm:pt-20">
        <SectionHead eyebrow="Our favorites" to="/shop">Most <em>loved</em></SectionHead>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6 lg:grid-cols-3">
          {featured.map((p) => <ProductCard key={p._id} p={p} />)}
        </div>
        {!featured.length && <p className="mt-8 text-ink/60">No fragrances yet. Add some from the admin panel.</p>}
      </section>

      <section className="mx-auto max-w-7xl px-3 pt-14 sm:px-5 sm:pt-20">
        <Eyebrow className="text-ink">By family</Eyebrow>
        <h2 className="mt-3 font-display text-3xl sm:text-4xl md:text-5xl">Find your <em>family</em></h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {families.map((f) => (
            <Link key={f.name} to={`/shop?family=${f.name}`} className={`group relative overflow-hidden rounded-3xl border border-ink/5 bg-gradient-to-br ${f.tint} to-white p-4 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-6`}>
              <span className="mb-6 block h-10 w-10 rounded-full shadow-inner transition duration-300 group-hover:scale-110" style={{ background: `radial-gradient(circle at 30% 30%, #fff8, ${f.dot})` }} />
              <div className="font-display text-2xl">{f.name}</div>
              <div className="mt-1 text-sm text-ink/60">{f.note}</div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold opacity-0 transition group-hover:opacity-100">Shop {f.name.toLowerCase()} <Arrow /></span>
            </Link>
          ))}
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-14 sm:px-5 sm:pt-20">
          <Eyebrow className="text-ink">Reviews</Eyebrow>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl md:text-5xl">Loved by <em>customers</em></h2>
          <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {reviews.slice(0, 3).map((r) => (
              <Link key={r._id} to={`/product/${r.product._id}`} className="card flex flex-col p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <Stars value={r.rating} size={18} />
                <p className="mt-4 line-clamp-5 flex-1 text-[15px] leading-relaxed text-ink/80">“{r.comment}”</p>
                <p className="mt-5 text-sm"><b className="font-semibold">{r.name}</b>{r.verified && <span className="ml-2 rounded-full bg-glass px-2 py-0.5 text-[11px] font-semibold text-resin">Verified buyer</span>}</p>
                <p className="text-xs text-ink/50">on {r.product.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-3 pt-14 sm:px-5 sm:pt-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#240A28] via-[#3B1140] to-[#14100F] px-6 py-12 text-center text-white shadow-lift sm:rounded-[2.75rem] sm:py-16">
          <span aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#C58BCB]/25 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-gold/25 blur-3xl" />
          <div className="relative">
            <Eyebrow className="justify-center">Find your signature</Eyebrow>
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl sm:text-5xl [&_em]:!text-gold">A scent that feels like <em>you.</em></h2>
            <p className="mx-auto mt-4 max-w-md text-white/75">Browse the collection, or ask customer care to help you choose.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/shop" className="btn bg-white text-ink hover:bg-gold">Shop fragrances <Arrow /></Link>
              <Link to="/support" className="btn border border-white/40 text-white hover:bg-white/10">Ask customer care</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
