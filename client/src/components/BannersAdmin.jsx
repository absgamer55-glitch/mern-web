import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fileToDataUrl } from '../image.js';
import { bannerImage, loadBanners, TONES, endsLabel } from '../banners.js';

const PLACEMENTS = {
  strip: 'Top strip (thin bar above the menu)',
  hero: 'Big slide on the home page',
  tile: 'Offer tile under the home slide',
};
const blank = { placement: 'tile', title: '', eyebrow: '', subtitle: '', cta: '', link: '', tone: 'plum', sort: 0, active: true, endsAt: '' };

// Ready-made ideas. They only fill the form; nothing is saved until you press Save.
const PRESETS = {
  'Sale': { placement: 'hero', tone: 'plum', eyebrow: 'Limited time', title: 'The big *perfume sale*', subtitle: 'Up to 30% off selected fragrances.', cta: 'Shop the sale', link: '/shop' },
  'New arrival': { placement: 'tile', tone: 'gold', eyebrow: 'Just landed', title: 'New *fragrances* are here', subtitle: 'Be the first to try them.', cta: 'See what is new', link: '/shop' },
  'Free delivery': { placement: 'strip', tone: 'dark', eyebrow: '', title: 'Free delivery', subtitle: 'on orders above Rs. 5,000', cta: 'Shop now', link: '/shop' },
  'Gift idea': { placement: 'tile', tone: 'cream', eyebrow: 'Gifting', title: 'A scent they will *remember*', subtitle: 'Find the right bottle for someone special.', cta: 'Browse gifts', link: '/shop' },
};

const toLocalInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
};

export default function BannersAdmin({ onMsg }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [img, setImg] = useState({ touched: false, value: '', preview: '' }); // value: '' means "no photo"
  const [urlInput, setUrlInput] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/products/banners/all').then(setList).catch((e) => onMsg(e.message));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const reset = () => { setForm(blank); setEditing(null); setImg({ touched: false, value: '', preview: '' }); setUrlInput(''); };

  const pickFile = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true); onMsg('');
    try { const url = await fileToDataUrl(f, 2400, 0.92); setImg({ touched: true, value: url, preview: url }); }
    catch (err) { onMsg(err.message); }
    setBusy(false);
  };
  const addUrl = () => {
    const u = urlInput.trim();
    if (!/^https?:\/\//i.test(u)) return onMsg('Paste a full image link that starts with https://');
    setImg({ touched: true, value: u, preview: u }); setUrlInput(''); onMsg('');
  };
  const removeImg = () => setImg({ touched: true, value: '', preview: '' });

  const save = async (e) => {
    e.preventDefault(); onMsg('');
    const body = { ...form, sort: Number(form.sort) || 0, endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null };
    if (img.touched) body.image = img.value; // untouched photo stays as it is on the server
    try {
      await api(editing ? `/products/banners/${editing}` : '/products/banners', { method: editing ? 'PUT' : 'POST', body });
      onMsg(editing ? 'Banner updated.' : 'Banner added. It is live on the website now.');
      reset(); load(); loadBanners(true).catch(() => {});
    } catch (err) {
      onMsg(/too large/i.test(err.message) ? 'That photo is too big for the server limit. Try a smaller photo.' : err.message);
    }
  };

  const edit = (b) => {
    setEditing(b._id);
    setForm({ ...blank, ...b, endsAt: toLocalInput(b.endsAt) });
    setImg({ touched: false, value: '', preview: bannerImage(b) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const toggle = async (b) => {
    try {
      await api(`/products/banners/${b._id}`, { method: 'PUT', body: { ...b, endsAt: b.endsAt || null, active: !b.active } });
      load(); loadBanners(true).catch(() => {});
    } catch (err) { onMsg(err.message); }
  };
  const del = async (b) => {
    if (!confirm(`Delete "${b.title}"? This can't be undone.`)) return;
    try { await api(`/products/banners/${b._id}`, { method: 'DELETE' }); onMsg('Banner deleted.'); load(); loadBanners(true).catch(() => {}); }
    catch (err) { onMsg(err.message); }
  };
  const usePreset = (name) => { if (name) setForm({ ...blank, ...PRESETS[name] }); };

  const hasPhoto = form.placement !== 'strip';
  const t = TONES[form.tone] || TONES.plum;

  return (
    <div className="mt-8">
      <form onSubmit={save} className="space-y-6 rounded-3xl border border-ink/10 bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl">{editing ? 'Edit banner' : 'Add banner or offer'}</h2>
          {!editing && (
            <select className="field !w-52" value="" onChange={(e) => usePreset(e.target.value)} aria-label="Start from an idea">
              <option value="">Start from an idea…</option>
              {Object.keys(PRESETS).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          )}
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2"><label className="label">Where to show it</label>
            <select className="field" value={form.placement} onChange={set('placement')}>
              {Object.entries(PLACEMENTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div><label className="label">Colour</label>
            <select className="field" value={form.tone} onChange={set('tone')}>
              {Object.entries(TONES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="md:col-span-2"><label className="label">Title</label>
            <input className="field" maxLength={120} value={form.title} onChange={set('title')} required placeholder="Winter sale *30% off*" />
            <p className="mt-1 text-xs text-ink/60">Put stars around the words you want in italics, like *30% off*.</p>
          </div>
          <div><label className="label">Small label above the title</label><input className="field" maxLength={60} value={form.eyebrow} onChange={set('eyebrow')} placeholder="Limited time" /></div>
          <div className="md:col-span-3"><label className="label">Short text</label><input className="field" maxLength={240} value={form.subtitle} onChange={set('subtitle')} placeholder="Up to 30% off selected fragrances." /></div>
          <div><label className="label">Button text</label><input className="field" maxLength={40} value={form.cta} onChange={set('cta')} placeholder="Shop now" /></div>
          <div className="md:col-span-2"><label className="label">Button link</label>
            <input className="field" maxLength={300} value={form.link} onChange={set('link')} placeholder="/shop or /shop?family=Woody or /product/… or https://…" />
          </div>
          <div><label className="label">Hides itself on (optional)</label><input type="datetime-local" className="field" value={form.endsAt} onChange={set('endsAt')} /></div>
          <div><label className="label">Order (small number first)</label><input type="number" className="field" value={form.sort} onChange={set('sort')} /></div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={form.active} onChange={set('active')} /> Show on the website</label>
        </section>

        {hasPhoto && (
          <section>
            <h3 className="font-display text-xl">Photo <span className="text-sm text-ink/60">(optional)</span></h3>
            <p className="mt-1 text-sm text-ink/60">Shown on the right side. A wide photo with the bottle on the right looks best.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {img.preview && <img src={img.preview} alt="Banner photo" className="h-24 w-40 rounded-xl object-cover" />}
              <label className={`btn-line cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
                {busy ? 'Processing…' : img.preview ? 'Change photo' : 'Upload photo'}
                <input type="file" accept="image/*" className="sr-only" onChange={pickFile} />
              </label>
              <input className="field !w-72 max-w-full" placeholder="or paste an image link (https://…)" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} aria-label="Image link" />
              <button type="button" className="btn-line" onClick={addUrl}>Add link</button>
              {img.preview && <button type="button" className="text-sm text-red-400 underline" onClick={removeImg}>Remove photo</button>}
            </div>
          </section>
        )}

        <div className={`rounded-2xl px-5 py-4 text-sm ${t.bg} ${t.dark ? 'text-ivory' : 'text-night'}`}>
          <span className="text-xs uppercase tracking-[0.25em] opacity-75">Preview{form.eyebrow ? ` · ${form.eyebrow}` : ''}</span>
          <p className="mt-1 font-display text-xl">{form.title.replace(/\*/g, '') || 'Your title appears here'}</p>
          {form.subtitle && <p className="mt-1 opacity-85">{form.subtitle}</p>}
        </div>

        <div className="flex gap-3">
          <button className="btn-dark" disabled={busy}>{editing ? 'Save changes' : 'Add banner'}</button>
          {(editing || form.title) && <button type="button" className="btn-line" onClick={reset}>{editing ? 'Cancel' : 'Clear'}</button>}
        </div>
      </form>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-ink/20 text-ink/60"><tr><th className="py-3">Banner</th><th>Where</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.map((b) => {
              const over = b.endsAt && new Date(b.endsAt) <= new Date();
              return (
                <tr key={b._id} className="border-b border-ink/10">
                  <td className="py-3">
                    <span className="flex items-center gap-3">
                      {b.hasImage ? <img src={bannerImage(b)} alt="" className="h-10 w-16 rounded-lg object-cover" /> : <span className="h-10 w-16 rounded-lg bg-glass" />}
                      <span className="font-medium">{b.title.replace(/\*/g, '')}</span>
                    </span>
                  </td>
                  <td>{{ strip: 'Top strip', hero: 'Home slide', tile: 'Offer tile' }[b.placement]}</td>
                  <td>{over ? 'Ended' : b.active ? <>Live{endsLabel(b) ? ` · ${endsLabel(b).toLowerCase()}` : ''}</> : 'Hidden'}</td>
                  <td className="space-x-4 text-right">
                    <button className="underline" onClick={() => toggle(b)}>{b.active ? 'Hide' : 'Show'}</button>
                    <button className="underline" onClick={() => edit(b)}>Edit</button>
                    <button className="text-red-400 underline" onClick={() => del(b)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="py-6 text-ink/60">No banners yet. Pick “Start from an idea…” above to add your first offer.</p>}
      </div>
    </div>
  );
}
