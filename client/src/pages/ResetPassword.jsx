import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

export default function ResetPassword() {
  useSeo({ title: 'New password | FD Scents', noindex: true });
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await api('/auth/reset', { method: 'POST', body: { token, password } }); setDone(true); }
    catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-5 py-10">
      <Eyebrow className="mb-4">Account help</Eyebrow>
      <h1 className="font-display text-5xl">New <em>password</em></h1>
      {done ? (
        <div className="mt-8">
          <p className="rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3" role="status">Your password has been changed.</p>
          <Link to="/login" className="btn-dark mt-6 w-full">Sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <div><label className="label" htmlFor="password">New password (8 or more characters)</label><input id="password" type="password" minLength={8} className="field" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button disabled={busy} className="btn-dark w-full">{busy ? 'Saving…' : 'Change password'}</button>
          <p className="text-sm"><Link to="/forgot-password" className="underline">Ask for a new link</Link></p>
        </form>
      )}
    </div>
  );
}
