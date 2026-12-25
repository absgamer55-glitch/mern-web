import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from '../api.js';

const blank = { code: '', type: 'percent', value: '10', minOrder: '0', usageLimit: '0', expiresAt: '' };
const TYPES = { percent: 'Percent off', fixed: 'Rs. off', freeship: 'Free delivery' };

// Admin > Coupons: codes customers type in the cart.
export default function CouponsAdmin({ onMsg }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);

  const load = () => api('/coupons').then(setList).catch((e) => onMsg(e.message));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault(); onMsg(''); setBusy(true);
    try {
      await api('/coupons', { method: 'POST', body: { ...form, value: Number(form.value) || 0, minOrder: Number(form.minOrder) || 0, usageLimit: Number(form.usageLimit) || 0, expiresAt: form.expiresAt || null } });
      setForm(blank); load(); onMsg('Coupon created');
    } catch (err) { onMsg(err.message); }
    setBusy(false);
  };
  const toggle = async (c) => { try { await api(`/coupons/${c._id}`, { method: 'PUT', body: { active: !c.active } }); load(); } catch (err) { onMsg(err.message); } };
  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try { await api(`/coupons/${c._id}`, { method: 'DELETE' }); load(); } catch (err) { onMsg(err.message); }
  };
  const worth = (c) => (c.type === 'percent' ? `${c.value}% off` : c.type === 'fixed' ? `${money(c.value)} off` : 'Free delivery');

  return (
    <div className="space-y-8">
      <form onSubmit={create} className="card grid gap-4 p-6 sm:grid-cols-3">
        <h2 className="font-display text-2xl sm:col-span-3">New coupon</h2>
        <div><label className="label" htmlFor="cc">Code</label><input id="cc" className="field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="WELCOME10" required minLength={3} maxLength={30} /></div>
        <div><label className="label" htmlFor="ct">Type</label>
          <select id="ct" className="field" value={form.type} onChange={set('type')}>{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        {form.type !== 'freeship' && <div><label className="label" htmlFor="cv">{form.type === 'percent' ? 'Percent (1 to 100)' : 'Amount (Rs.)'}</label><input id="cv" type="number" min="1" className="field" value={form.value} onChange={set('value')} required /></div>}
        <div><label className="label" htmlFor="cm">Minimum order (Rs.)</label><input id="cm" type="number" min="0" className="field" value={form.minOrder} onChange={set('minOrder')} /></div>
        <div><label className="label" htmlFor="cu">Times it can be used (0 = unlimited)</label><input id="cu" type="number" min="0" className="field" value={form.usageLimit} onChange={set('usageLimit')} /></div>
        <div><label className="label" htmlFor="ce">Expires on (optional)</label><input id="ce" type="date" className="field" value={form.expiresAt} onChange={set('expiresAt')} /></div>
        <div className="sm:col-span-3"><button disabled={busy} className="btn-dark">{busy ? 'Saving…' : 'Create coupon'}</button></div>
      </form>

      <div className="space-y-3">
        {list.length === 0 && <p className="text-ink/60">No coupons yet.</p>}
        {list.map((c) => (
          <div key={c._id} className="card flex flex-wrap items-center gap-4 p-4">
            <b className="font-mono text-lg">{c.code}</b>
            <span>{worth(c)}</span>
            <span className="text-sm text-ink/70">{c.minOrder > 0 ? `from ${money(c.minOrder)} · ` : ''}used {c.usedCount}{c.usageLimit > 0 ? ` of ${c.usageLimit}` : ''}{c.expiresAt ? ` · ends ${new Date(c.expiresAt).toLocaleDateString()}` : ''}</span>
            <span className="ml-auto flex gap-2">
              <button onClick={() => toggle(c)} className="btn-line !py-2">{c.active ? 'Turn off' : 'Turn on'}</button>
              <button onClick={() => remove(c)} className="btn-line !py-2 !text-red-500">Delete</button>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
