import Eyebrow from './Eyebrow.jsx';

// Shared look for the Privacy and Return policy pages.
export const Section = ({ title, children }) => (
  <section className="mt-10">
    <h2 className="font-display text-2xl sm:text-3xl">{title}</h2>
    <div className="mt-3 space-y-3 leading-relaxed text-ink/80">{children}</div>
  </section>
);

export const List = ({ items }) => (
  <ul className="list-disc space-y-2 pl-5 marker:text-resin">{items.map((i) => <li key={i}>{i}</li>)}</ul>
);

export default function PolicyPage({ eyebrow, title, updated, intro, children }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
      <h1 className="font-display text-4xl sm:text-5xl md:text-6xl">{title}</h1>
      <p className="mt-3 text-sm text-ink/50">Last updated: {updated}</p>
      {intro && <div className="mt-8 rounded-2xl bg-glass px-5 py-4 leading-relaxed">{intro}</div>}
      {children}
    </div>
  );
}
