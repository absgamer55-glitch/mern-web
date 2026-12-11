import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

export default function Register() {
  useSeo({ title: 'Create account | FD Scents', noindex: true });
  const { register } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '', marketingOptIn: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await register(form.name, form.email, form.password, form.marketingOptIn); nav(state?.from || '/shop'); }
    catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-5 py-10">
      <Eyebrow className="mb-4">Join FD Scents</Eyebrow>
      <h1 className="font-display text-5xl">Create <em>account</em></h1>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div><label className="label" htmlFor="name">Full name</label><input id="name" className="field" maxLength={80} minLength={2} autoComplete="name" value={form.name} onChange={set('name')} required /></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" maxLength={254} autoComplete="email" value={form.email} onChange={set('email')} required /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" className="field" value={form.password} onChange={set('password')} required /><p className="mt-1 text-xs text-ink/60">At least 8 characters.</p></div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-ink/80">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#14100F]" checked={form.marketingOptIn} onChange={set('marketingOptIn')} />
          <span>Email me about new fragrances, offers and sales. I can unsubscribe at any time.</span>
        </label>
        <p className="text-xs text-ink/60">By creating an account you agree to our <Link to="/privacy" className="underline">Privacy policy</Link> and <Link to="/returns" className="underline">Return policy</Link>.</p>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn-dark w-full">{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-sm text-ink/70">Already have an account? <Link to="/login" state={state} className="underline">Sign in</Link></p>
    </div>
  );
}
