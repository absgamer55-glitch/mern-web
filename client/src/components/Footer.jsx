import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

// Our own pages.
const socials = [
  { name: 'Instagram', label: 'Instagram @fdscents_08', href: 'https://www.instagram.com/fdscents_08/', icon: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" /></> },
  { name: 'TikTok', label: 'TikTok @fdscents.pk', href: 'https://www.tiktok.com/@fdscents.pk', icon: <><path d="M14 3v11.5a3.5 3.5 0 11-3.5-3.5" /><path d="M14 3c.3 2.5 2 4.2 5 4.5" /></> },
];
const families = ['Woody', 'Floral', 'Citrus', 'Amber', 'Fresh'];

export default function Footer() {
  return (
    <footer>
      <div className="relative overflow-hidden border-t border-gold/25 bg-gradient-to-br from-[#241127] via-[#1B0F1C] to-[#120A12] text-mist">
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
              <span>© {new Date().getFullYear()} FD Scents</span>
              <span>Founder: Daniyal Brohi</span>
              <span>Co-Founder: Faizan Khan</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
