import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

const Icon = ({ children }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const perks = [
  { title: 'Pay on delivery', accent: '#34D399', text: 'Pay when your order arrives at your door.',
    icon: <><path d="M2 6h11v9H2z" /><path d="M13 9h4l3 3v3h-7z" /><circle cx="6" cy="17" r="1.8" /><circle cx="16.5" cy="17" r="1.8" /></> },
  { title: 'Carefully packed', accent: '#FF8FB3', text: 'Every bottle is wrapped well before it ships.',
    icon: <><path d="M12 3l8 4v10l-8 4-8-4V7z" /><path d="M4 7l8 4 8-4M12 11v10" /></> },
  { title: 'Track every order', accent: '#7DD3FC', text: 'See each step from confirmed to delivered.',
    icon: <><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></> },
  { title: 'Real support', accent: '#C4A3FF', text: 'Raise a ticket about any order and we reply inside it.',
    icon: <><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /><path d="M19 20c0 1.5-2 2-5 2" /></> },
];

// Our own pages.
const socials = [
  { name: 'Instagram', label: 'Instagram @fdscents_08', href: 'https://www.instagram.com/fdscents_08/', icon: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" /></> },
  { name: 'TikTok', label: 'TikTok @fdscents.pk', href: 'https://www.tiktok.com/@fdscents.pk', icon: <><path d="M14 3v11.5a3.5 3.5 0 11-3.5-3.5" /><path d="M14 3c.3 2.5 2 4.2 5 4.5" /></> },
];
const families = ['Woody', 'Floral', 'Citrus', 'Amber', 'Fresh'];

export default function Footer() {
  return (
    <footer className="mt-16 sm:mt-20">
      <section className="mx-auto max-w-7xl px-3 sm:px-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {perks.map((p) => (
            <div key={p.title} className="card flex flex-col items-start p-5 sm:p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-night" style={{ background: p.accent }}><Icon>{p.icon}</Icon></span>
              <h3 className="mt-4 font-display text-lg sm:text-xl">{p.title}</h3>
              <p className="mt-1 text-sm text-ink/65">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="relative mt-12 overflow-hidden rounded-t-[2rem] bg-gradient-to-br from-[#241127] via-[#1B0F1C] to-[#120A12] text-mist sm:mt-16 sm:rounded-t-[3rem]">
        <svg className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 opacity-40 sm:h-80 sm:w-80 sm:opacity-60" viewBox="-100 -100 200 200" aria-hidden="true">
          <defs>
            <linearGradient id="petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B35FB0" /><stop offset="1" stopColor="#4A1650" /></linearGradient>
          </defs>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx="0" cy="-48" rx="22" ry="52" fill="url(#petal)" transform={`rotate(${a})`} />
          ))}
        </svg>

        <div className="relative mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-5 py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <Logo light align="left" size="lg" />
            <p className="mt-4 max-w-xs text-mist/80">Luxury perfumes for every mood, delivered across Pakistan.</p>
          </div>
          <div>
            <h4 className="font-display text-xl">Shop</h4>
            <ul className="mt-4 space-y-2 text-sm text-mist/70">
              <li><Link to="/shop" className="hover:text-white">All fragrances</Link></li>
              {families.map((f) => <li key={f}><Link to={`/shop?family=${f}`} className="hover:text-white">{f}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-display text-xl">Help</h4>
            <ul className="mt-4 space-y-2 text-sm text-mist/70">
              <li><Link to="/support" className="hover:text-white">Customer care</Link></li>
              <li><Link to="/orders" className="hover:text-white">Track an order</Link></li>
              <li><Link to="/cart" className="hover:text-white">Cart</Link></li>
              <li><Link to="/faq" className="hover:text-white">Questions and answers</Link></li>
              <li><Link to="/returns" className="hover:text-white">Return policy</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy policy</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-xl">Account</h4>
            <ul className="mt-4 space-y-2 text-sm text-mist/70">
              <li><Link to="/profile" className="hover:text-white">My profile</Link></li>
              <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
              <li><Link to="/register" className="hover:text-white">Create account</Link></li>
            </ul>
          </div>
        </div>

        <div className="relative border-t border-mist/15">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6">
            <div className="flex items-center gap-5">
              {socials.map((s) => (
                <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} className="text-mist/70 transition hover:text-white">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{s.icon}</svg>
                </a>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-mist/50">
              <Link to="/privacy" className="hover:text-white">Privacy policy</Link>
              <Link to="/returns" className="hover:text-white">Return policy</Link>
              <span>© {new Date().getFullYear()} </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
