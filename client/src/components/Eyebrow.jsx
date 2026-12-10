// Small spaced label with a gold dot: • OUR FAVORITES
export default function Eyebrow({ children, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
      <span className="text-[11px] font-semibold uppercase tracking-[0.24em] opacity-75 sm:text-xs">{children}</span>
    </div>
  );
}
