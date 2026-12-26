import { Link } from 'react-router-dom';

const team = [['Daniyal Brohi', 'Founder'], ['Faizan Khan', 'Co-Founder']];

export default function About() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-14 sm:py-20">
      <h1 className="font-display text-4xl md:text-6xl">About FD Scents</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/70">
        FD Scents is a fragrance store for people who want a scent that feels like their own. Browse woody, floral, citrus, amber and fresh perfumes, and pick the one that suits your day.
      </p>
      <p className="mt-4 max-w-2xl leading-relaxed text-ink/70">You pay on delivery by cash, Easypaisa or JazzCash.</p>

      <h2 className="mt-12 font-display text-3xl">The people behind it</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {team.map(([name, role]) => (
          <div key={name} className="rounded-3xl border border-gold/30 bg-gradient-to-br from-[#241127] to-[#120A12] p-6 text-ivory">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold font-display text-xl text-night">{name[0]}</span>
            <h3 className="mt-4 font-display text-2xl">{name}</h3>
            <p className="mt-1 text-sm text-gold">{role}</p>
          </div>
        ))}
      </div>

      <p className="mt-10"><Link to="/shop" className="btn bg-gold text-night">Shop all fragrances</Link></p>
    </div>
  );
}
