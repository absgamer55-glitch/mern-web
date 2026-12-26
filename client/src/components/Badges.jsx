// Concentration (EDP, EDT...) and how long the scent lasts. Both are set in Admin > Products.
export default function Badges({ p, className = '' }) {
  if (p.isBundle) return null;
  const list = [p.concentration ?? 'EDP', p.longevity && `Lasts ${p.longevity}`].filter(Boolean);
  if (!list.length) return null;
  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {list.map((t) => <span key={t} className="rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[10px] font-semibold text-gold sm:text-[11px]">{t}</span>)}
    </span>
  );
}
