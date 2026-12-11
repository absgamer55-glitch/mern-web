import { RANGES, isFiltered, emptyFilter } from '../orderFilters.js';

const chip = (on) => `rounded-full px-4 py-1.5 text-sm transition ${on ? 'bg-ink text-mist' : 'border border-ink/25 hover:border-ink/60'}`;

// `counts` = how many orders each status has inside the chosen time range.
export default function OrderFilters({ filter, onChange, statuses, counts, total, shown }) {
  const set = (patch) => onChange({ ...filter, ...patch });
  return (
    <div className="space-y-3 rounded-3xl border border-ink/10 bg-white/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-ink/50">Time</span>
        {RANGES.map(([id, label]) => (
          <button key={id} type="button" onClick={() => set({ range: id })} className={chip(filter.range === id)} aria-pressed={filter.range === id}>{label}</button>
        ))}
        {filter.range === 'custom' && (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-2">From <input type="date" className="field !w-auto !py-1.5" value={filter.from} max={filter.to || undefined} onChange={(e) => set({ from: e.target.value })} /></label>
            <label className="flex items-center gap-2">To <input type="date" className="field !w-auto !py-1.5" value={filter.to} min={filter.from || undefined} onChange={(e) => set({ to: e.target.value })} /></label>
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-ink/50">Status</span>
        <button type="button" onClick={() => set({ status: 'all' })} className={chip(filter.status === 'all')} aria-pressed={filter.status === 'all'}>All ({counts.all})</button>
        {statuses.map((s) => (
          <button key={s} type="button" onClick={() => set({ status: s })} className={`${chip(filter.status === s)} capitalize`} aria-pressed={filter.status === s}>{s} ({counts[s] || 0})</button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink/70">
        <span>Showing <b className="text-ink">{shown}</b> of {total} orders</span>
        {isFiltered(filter) && <button type="button" className="underline underline-offset-4" onClick={() => onChange(emptyFilter)}>Clear filters</button>}
      </div>
    </div>
  );
}
