import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useSeo } from '../seo.js';

// /faq shows the questions; /page/:slug shows one page written in the admin.
export default function Faq() {
  const { slug } = useParams();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/content').then(setItems).catch((e) => setError(e.message)); }, []);
  const page = slug && items?.find((i) => i.type === 'page' && i.slug === slug);
  const title = slug ? page?.title || 'Page' : 'Questions and answers';
  useSeo({ title: `${title} | FD Scents`, noindex: !!(slug && items && !page) });
  const faqs = items?.filter((i) => i.type === 'faq') || [];
  const pages = items?.filter((i) => i.type === 'page') || [];
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <h1 className="font-display text-4xl sm:text-5xl">{title}</h1>
      {error && <p className="mt-6 text-red-700" role="alert">{error}</p>}
      {!items && !error && <p className="mt-6 text-ink/60">Loading…</p>}
      {slug && items && <p className="mt-8 whitespace-pre-line leading-relaxed text-ink/80">{page ? page.body : 'This page was not found.'}</p>}
      {!slug && items && (
        <div className="mt-8">
          {!faqs.length && <p>No questions yet. <Link to="/support" className="underline">Ask customer care</Link>.</p>}
          {faqs.map((f) => (
            <details key={f._id} className="border-b border-ink/15 py-4">
              <summary className="cursor-pointer font-medium">{f.title}</summary>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/80">{f.body}</p>
            </details>
          ))}
          <ul className="mt-8 space-y-2">{pages.map((p) => <li key={p._id}><Link className="underline" to={`/page/${p.slug}`}>{p.title}</Link></li>)}</ul>
        </div>
      )}
    </div>
  );
}
