const STAR = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z';

function Row({ size }) {
  return (
    <span className="flex w-max">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={STAR} /></svg>
      ))}
    </span>
  );
}

// Read-only stars; partial values (4.3) fill part of the last star.
export default function Stars({ value = 0, size = 18, className = '' }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <span className={`relative inline-block align-middle ${className}`} role="img" aria-label={`${v.toFixed(1)} out of 5 stars`}>
      <span className="block text-ink/20"><Row size={size} /></span>
      <span className="absolute inset-y-0 left-0 block overflow-hidden text-gold" style={{ width: `${(v / 5) * 100}%` }}><Row size={size} /></span>
    </span>
  );
}
