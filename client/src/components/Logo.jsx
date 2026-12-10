// FD on top, SCENTS underneath. `light` = for dark backgrounds. `align` = center (navbar) or left (drawer, footer).
export default function Logo({ light = false, align = 'center', size = 'md', className = '' }) {
  const big = size === 'lg';
  const center = align === 'center';
  return (
    <span className={`inline-flex flex-col leading-none ${center ? 'items-center' : 'items-start'} ${className}`} aria-label="FD Scents">
      <span className={`font-display font-semibold tracking-[0.2em] ${center ? 'pl-[0.2em]' : ''} ${big ? 'text-6xl' : 'text-3xl sm:text-4xl'} ${light ? 'text-white' : 'text-ink'}`}>FD</span>
      <span className={`font-semibold uppercase ${center ? 'pl-[0.55em]' : ''} ${big ? 'mt-2 text-sm tracking-[0.55em]' : 'mt-1 text-[9px] tracking-[0.55em] sm:text-[10px]'} ${light ? 'text-gold' : 'text-resin'}`}>Scents</span>
    </span>
  );
}
