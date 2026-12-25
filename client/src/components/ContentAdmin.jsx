import { useEffect, useState } from 'react';
import { api } from '../api.js';

const blank = { type: 'faq', title: '', body: '', order: 0, published: true };

export default function ContentAdmin({ onMsg }) {
  const [items, setItems] = useState([]);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const load = () => api('/content/all').then(setItems).catch((e) => onMsg(e.message));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault(); setBusy(true); onMsg('');
    try {
      await api(f._id ? `/content/${f._id}` : '/content', { method: f._id ? 'PUT' : 'POST', body: f });
      setF(blank); await load(); onMsg('Saved.');
    } catch (err) { onMsg(err.message); }
    setBusy(false);
  };
  const remove = async (i) => {
    if (!window.confirm(`Delete "${i.title}"?`)) return;
    try { await api(`/content/${i._id}`, { method: 'DELETE' }); if (f._id === i._id) setF(blank); await load(); } catch (err) { onMsg(err.message); }
  };

  return (
    <div className="mt-8 grid gap-8 md:grid-cols-2">
      <form onSubmit={save} className="space-y-4">
        <select className="field" value={f.type} onChange={set('type')} aria-label="Type"><option value="faq">FAQ question</option><option value="page">Page</option></select>
        <input className="field" placeholder={f.type === 'faq' ? 'Question' : 'Page title'} value={f.title} onChange={set('title')} maxLength="200" required />
        <textarea className="field" rows="8" placeholder={f.type === 'faq' ? 'Answer' : 'Page text'} value={f.body} onChange={set('body')} maxLength="20000" required />
        <label className="label" htmlFor="order">Position (smaller shows first)</label>
        <input id="order" type="number" className="field" value={f.order} onChange={set('order')} />
        <label className="flex gap-2"><input type="checkbox" checked={f.published} onChange={set('published')} /> Show on the website</label>
        <button className="btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        {f._id && <button type="button" className="ml-3 underline" onClick={() => setF(blank)}>Cancel</button>}
      </form>
      <ul className="space-y-3">
        {!items.length && <li className="text-ink/60">Nothing yet. Add your first question.</li>}
        {items.map((i) => (
          <li key={i._id} className="rounded-xl border border-ink/15 p-3">
            <b>{i.title}</b>
            <p className="text-xs text-ink/60">{i.type === 'faq' ? 'FAQ' : `/page/${i.slug}`}{i.published ? '' : ' (hidden)'}</p>
            <button className="mr-3 text-sm underline" onClick={() => setF(i)}>Edit</button>
            <button className="text-sm underline" onClick={() => remove(i)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
