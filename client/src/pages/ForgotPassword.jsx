import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

export default function ForgotPassword() {
  useSeo({ title: 'Forgot password | FD Scents', noindex: true });
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { setMsg((await api('/auth/forgot', { method: 'POST', body: { email } })).message); }
    catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-5 py-10">
      <Eyebrow className="mb-4">Account help</Eyebrow>
      <h1 className="font-display text-5xl">Forgot <em>password</em></h1>
      {msg ? (
        <p className="mt-8 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3" role="status">{msg} Check your spam folder too.</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <p className="text-sm text-ink/70">Enter your email and we will send you a link to choose a new password.</p>
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button disabled={busy} className="btn-dark w-full">{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link to="/login" className="underline">Back to sign in</Link></p>
    </div>
  );
}
