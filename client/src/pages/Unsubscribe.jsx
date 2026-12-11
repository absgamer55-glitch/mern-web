import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Eyebrow from '../components/Eyebrow.jsx';
import { useSeo } from '../seo.js';

// The page behind the "Unsubscribe" link in our emails. A button (not just opening the link) confirms it.
export default function Unsubscribe() {
  useSeo({ title: 'Unsubscribe | FD Scents', noindex: true });
  const { token } = useParams();
  const [state, setState] = useState('ask'); // ask | busy | done | error
  const [error, setError] = useState('');

  const go = async () => {
    setState('busy'); setError('');
    try { await api(`/auth/unsubscribe/${encodeURIComponent(token)}`, { method: 'POST' }); setState('done'); }
    catch (e) { setError(e.message); setState('error'); }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-5 py-10">
      <Eyebrow className="mb-4">Email preferences</Eyebrow>
      {state === 'done' ? (
        <>
          <h1 className="font-display text-4xl">You are <em>unsubscribed</em></h1>
          <p className="mt-4 text-ink/70">You will not get offer emails from FD Scents any more. Order updates still reach you on the website.</p>
          <Link to="/" className="btn-dark mt-8 self-start">Back to the shop</Link>
        </>
      ) : (
        <>
          <h1 className="font-display text-4xl">Stop <em>offer emails?</em></h1>
          <p className="mt-4 text-ink/70">Press the button and we will stop sending you news and offers.</p>
          {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
          <button onClick={go} disabled={state === 'busy'} className="btn-dark mt-8 self-start">{state === 'busy' ? 'Please wait…' : 'Unsubscribe me'}</button>
        </>
      )}
    </div>
  );
}
