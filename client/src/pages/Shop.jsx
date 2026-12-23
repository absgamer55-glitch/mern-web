import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { loadProducts } from '../useProducts.js';
import { searchProducts } from '../search.js';
import ProductCard from '../components/ProductCard.jsx';
import Eyebrow from '../components/Eyebrow.jsx';
import { useFavs } from '../context/FavContext.jsx';
import { useSeo, SITE } from '../seo.js';

const FAMILIES = ['Woody', 'Floral', 'Citrus', 'Amber', 'Fresh', 'Bundle']; // Bundle = the bundle packs

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const family = params.get('family') || '';
  const q = params.get('q') || '';
  useSeo({
    title: family ? `${family} perfumes | FD Scents` : 'Shop perfumes | FD Scents',
    description: family
      ? `Shop ${family.toLowerCase()} perfumes from FD Scents. Delivered across Pakistan, pay on delivery.`
      : SITE.description,
    path: family ? `/shop?family=${family}` : '/shop',
    noindex: !!q.trim(), // search results are not pages for Google
  });
  const { ids } = useFavs();
  const [saved, setSaved] = useState(false);
  const [all, setAll] = useState([]);
  const [state, setState] = useState('loading');

  useEffect(() => {
    loadProducts(true).then((d) => { setAll(d); setState('ok'); }).catch(() => setState('error'));
  }, []);

  const byFamily = family === 'Bundle' ? all.filter((p) => p.isBundle) : family ? all.filter((p) => !p.isBundle && p.family === family) : all;
  const result = q.trim() ? searchProducts(byFamily, q) : { items: byFamily, fuzzy: false, closest: false };

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const shown = saved ? result.items.filter((p) => ids.includes(p._id)) : result.items;
  const chip = (on) => `shrink-0 whitespace-nowrap rounded-full border px-5 py-2 text-sm font-medium transition ${on ? 'border-ink bg-ink text-white shadow-md' : 'border-ink/10 bg-white hover:border-ink/40'}`;

  return (
    <div className="mx-auto max-w-7xl px-3 py-10 sm:px-5 sm:py-14">
      <div className="rounded-[2rem] bg-gradient-to-br from-[#FBEFE4] via-[#F5DFCB] to-[#EBD0B1] px-6 py-8 shadow-soft sm:rounded-[2.5rem] sm:px-10 sm:py-12">
        <Eyebrow className="mb-3">The collection</Eyebrow>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl">{family ? <>{family} <em>fragrances</em></> : <>All <em>fragrances</em></>}</h1>
      </div>
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {['', ...FAMILIES].map((f) => (
          <button key={f || 'all'} onClick={() => update({ family: f })} className={chip(family === f)}>{f || 'All'}</button>
        ))}
        <button onClick={() => setSaved((s) => !s)} aria-pressed={saved} className={chip(saved)}>Saved ♥</button>
        </div>
        <input value={q} onChange={(e) => update({ q: e.target.value })} placeholder="Search by name" className="field sm:!w-56" aria-label="Search fragrances" />
      </div>

      {state === 'ok' && q.trim() && result.closest && shown.length > 0 && <p className="mt-8 rounded-xl bg-glass/60 px-4 py-3 text-sm">No exact match for “{q.trim()}”. These look closest:</p>}
      {state === 'ok' && q.trim() && !result.closest && result.fuzzy && shown.length > 0 && <p className="mt-8 rounded-xl bg-glass/60 px-4 py-3 text-sm">Showing closest matches for “{q.trim()}”.</p>}
      {state === 'loading' && <p className="mt-12 text-ink/60">Loading…</p>}
      {state === 'error' && <p className="mt-12">Couldn't load fragrances. Check that the server is running.</p>}
      {state === 'ok' && !shown.length && <p className="mt-12 text-ink/60">{saved ? 'Nothing saved yet. Tap the heart on a fragrance.' : 'Nothing matches. Try another family or clear the search.'}</p>}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((p) => <ProductCard key={p._id} p={p} />)}
      </div>
    </div>
  );
}
