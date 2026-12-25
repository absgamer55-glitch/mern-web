import { useEffect, useState } from 'react';
import { api, money } from '../api.js';

const iso = (d) => d.toISOString().slice(0, 10);
const ago = (n) => iso(new Date(Date.now() - n * 86400000));
const CATS = { packaging: 'Packaging', shipping: 'Courier / shipping', advertising: 'Advertising', other: 'Other' };

// Admin > Dashboard: real numbers from orders, products and the expenses entered here.
export default function DashboardAdmin({ onMsg }) {
  const [from, setFrom] = useState(ago(29));
  const [to, setTo] = useState(iso(new Date()));
  const [s, setS] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [ex, setEx] = useState({ category: 'advertising', amount: '', note: '', date: iso(new Date()) });
  const qs = `?from=${from}&to=${to}`;

  const load = () => {
    api(`/admin/stats${qs}`).then(setS).catch((e) => onMsg(e.message));
    api(`/admin/expenses${qs}`).then(setExpenses).catch(() => {});
  };
  useEffect(() => { load(); }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const addExpense = async (e) => {
    e.preventDefault(); onMsg('');
    try { await api('/admin/expenses', { method: 'POST', body: { ...ex, amount: Number(ex.amount) } }); setEx({ ...ex, amount: '', note: '' }); load(); }
    catch (err) { onMsg(err.message); }
  };
  const delExpense = async (id) => { try { await api(`/admin/expenses/${id}`, { method: 'DELETE' }); load(); } catch (err) { onMsg(err.message); } };
  const preset = (n) => { setFrom(ago(n - 1)); setTo(iso(new Date())); };

  if (!s) return <p className="text-ink/60">Loading…</p>;
  const max = Math.max(1, ...s.series.map((d) => d.revenue));
  const card = (label, value, hint) => (
    <div className="rounded-2xl border border-ink/10 bg-white p-4"><p className="text-xs uppercase tracking-widest text-ink/60">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p>{hint && <p className="mt-1 text-xs text-ink/60">{hint}</p>}</div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="df">From</label><input id="df" type="date" className="field" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label" htmlFor="dt">To</label><input id="dt" type="date" className="field" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        {[[7, '7 days'], [30, '30 days'], [90, '90 days']].map(([n, l]) => <button key={n} onClick={() => preset(n)} className="btn-line !py-2">{l}</button>)}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card('Revenue', money(s.revenue), 'Delivered orders')}
        {card('Orders', s.totalOrders, `${s.count.delivered} delivered`)}
        {card('Average order', money(s.averageOrder), 'Delivered orders')}
        {card('Still open', money(s.openValue), 'Pending to shipped')}
        {card('Pending', s.count.pending + s.count.confirmed + s.count.packed)}
        {card('Shipped', s.count.shipped)}
        {card('Cancelled', s.count.cancelled)}
        {card('Returned', s.count.returned)}
      </div>

      <section className="rounded-3xl border border-ink/10 bg-white p-5">
        <h2 className="font-display text-2xl">Revenue by day</h2>
        {s.series.length === 0 ? <p className="mt-3 text-ink/60">No delivered orders in this period.</p> : (
          <div className="mt-4 overflow-x-auto">
            <div className="flex h-44 items-end gap-1" style={{ minWidth: `${s.series.length * 22}px` }}>
              {s.series.map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center justify-end" title={`${d.date}: ${money(d.revenue)} · ${d.orders} order${d.orders === 1 ? '' : 's'}`}>
                  <div className="w-full rounded-t bg-gold" style={{ height: `${Math.max(3, (d.revenue / max) * 100)}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-ink/60"><span>{s.series[0].date}</span><span>{s.series[s.series.length - 1].date}</span></div>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-ink/10 bg-white p-5">
        <h2 className="font-display text-2xl">Profit (estimate)</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {card('Revenue', money(s.revenue))}
          {card('Cost of perfumes', money(s.cogs))}
          {card('Gross profit', money(s.grossProfit))}
          {card('Net profit', money(s.netProfit), `After ${money(s.expenseTotal)} expenses`)}
        </div>
        {s.missingCost > 0 && <p className="mt-3 text-sm text-[#FF8FB3]">{s.missingCost} delivered item line{s.missingCost === 1 ? ' has' : 's have'} no cost price (older orders), so profit is higher than real. Set a cost price on each product for new orders.</p>}

        <h3 className="mt-6 font-display text-xl">Expenses</h3>
        <form onSubmit={addExpense} className="mt-3 flex flex-wrap items-end gap-3">
          <div><label className="label" htmlFor="ed">Date</label><input id="ed" type="date" className="field" value={ex.date} onChange={(e) => setEx({ ...ex, date: e.target.value })} required /></div>
          <div><label className="label" htmlFor="ec">Type</label><select id="ec" className="field" value={ex.category} onChange={(e) => setEx({ ...ex, category: e.target.value })}>{Object.entries(CATS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="label" htmlFor="ea">Amount (Rs.)</label><input id="ea" type="number" min="1" className="field !w-32" value={ex.amount} onChange={(e) => setEx({ ...ex, amount: e.target.value })} required /></div>
          <div className="min-w-[10rem] flex-1"><label className="label" htmlFor="en">Note</label><input id="en" className="field" maxLength={200} value={ex.note} onChange={(e) => setEx({ ...ex, note: e.target.value })} /></div>
          <button className="btn-dark !py-3">Add</button>
        </form>
        <ul className="mt-4 divide-y divide-ink/10 text-sm">
          {expenses.length === 0 && <li className="py-2 text-ink/60">No expenses in this period.</li>}
          {expenses.map((e) => (
            <li key={e._id} className="flex items-center gap-3 py-2">
              <span className="w-24 text-ink/60">{iso(new Date(e.date))}</span><span className="w-40">{CATS[e.category]}</span><b className="w-28">{money(e.amount)}</b><span className="flex-1 text-ink/70">{e.note}</span>
              <button onClick={() => delExpense(e._id)} className="text-red-500 underline">Delete</button>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl border border-ink/10 bg-white p-5">
          <h2 className="font-display text-2xl">Best sellers</h2>
          <ul className="mt-3 space-y-2 text-sm">{s.bestSellers.length === 0 && <li className="text-ink/60">No sales yet.</li>}{s.bestSellers.map((b) => <li key={b.name} className="flex justify-between gap-2"><span>{b.name}</span><b>{b.qty} sold</b></li>)}</ul>
        </section>
        <section className="rounded-3xl border border-ink/10 bg-white p-5">
          <h2 className="font-display text-2xl">Low stock</h2>
          <ul className="mt-3 space-y-2 text-sm">{s.lowStock.length === 0 && <li className="text-ink/60">Nothing is running low.</li>}{s.lowStock.map((p) => <li key={p._id} className="flex justify-between gap-2"><span>{p.name}</span><b className={p.stock === 0 ? 'text-red-500' : ''}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</b></li>)}</ul>
        </section>
        <section className="rounded-3xl border border-ink/10 bg-white p-5">
          <h2 className="font-display text-2xl">Recent orders</h2>
          <ul className="mt-3 space-y-2 text-sm">{s.recent.length === 0 && <li className="text-ink/60">No orders in this period.</li>}{s.recent.map((o) => <li key={o._id} className="flex justify-between gap-2"><span>{o.name} · <span className="capitalize text-ink/60">{o.status}</span></span><b>{money(o.total)}</b></li>)}</ul>
        </section>
      </div>
    </div>
  );
}
