import { useEffect, useState } from 'react';
import { api } from '../api.js';

const STATUS = { sending: 'Sending…', done: 'Sent', failed: 'Failed', interrupted: 'Stopped (server restarted)' };

// Admin > Email: write one message and send it to everyone who ticked the box when creating their account.
export default function EmailAdmin({ onMsg }) {
  const [info, setInfo] = useState(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/marketing/summary').then(setInfo).catch((e) => onMsg(e.message));
  useEffect(() => { load(); }, []);
  // While an email is going out, check progress every few seconds.
  const sending = info?.sending || info?.campaigns?.some((c) => c.status === 'sending');
  useEffect(() => {
    if (!sending) return undefined;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [sending]);

  const send = async (test) => {
    onMsg('');
    if (!test && !window.confirm(`Send this email to ${info.subscribers} customer${info.subscribers === 1 ? '' : 's'}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const r = await api('/marketing/send', { method: 'POST', body: { subject, message, test } });
      if (test) onMsg(`Test email sent to ${r.to}. Check your inbox (and spam).`);
      else { onMsg('Sending started. You can watch the progress below.'); setSubject(''); setMessage(''); }
      load();
    } catch (e) { onMsg(e.message); }
    setBusy(false);
  };

  if (!info) return <p className="mt-8 text-ink/60">Loading…</p>;
  const ready = subject.trim().length >= 3 && message.trim().length >= 10;

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <h2 className="font-display text-2xl">Email your customers</h2>
        <p className="mt-2 text-sm text-ink/70">
          Goes only to the <b>{info.subscribers}</b> customer{info.subscribers === 1 ? '' : 's'} who ticked the email box when creating their account.
          Every email has an Unsubscribe link, and customers can also switch it off in their profile.
        </p>
        {!info.mailConfigured && (
          <p className="mt-4 rounded-xl bg-glass px-4 py-3 text-sm">
            Email is not set up yet. Add <code>SMTP_HOST</code>, <code>SMTP_USER</code> and <code>SMTP_PASS</code> to <code>server/.env</code> and restart the server (steps are in the README).
          </p>
        )}
        <div className="mt-5 space-y-4">
          <div><label className="label" htmlFor="mk-subject">Subject</label><input id="mk-subject" className="field" maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="New arrivals are here" /></div>
          <div>
            <label className="label" htmlFor="mk-msg">Message</label>
            <textarea id="mk-msg" className="field min-h-[12rem]" maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={'Write plain text. Leave a blank line between paragraphs.\n\nEach customer sees "Hi <first name>," at the top and a Shop button at the bottom.'} />
            <p className="mt-1 text-xs text-ink/50">{message.length} / 5000</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-line" disabled={busy || !ready || !info.mailConfigured} onClick={() => send(true)}>Send test to me</button>
            <button type="button" className="btn-dark" disabled={busy || sending || !ready || !info.mailConfigured || !info.subscribers} onClick={() => send(false)}>
              {sending ? 'Sending…' : `Send to ${info.subscribers} customer${info.subscribers === 1 ? '' : 's'}`}
            </button>
          </div>
          <p className="text-xs text-ink/50">Tip: always send a test to yourself first. Most email providers allow a few hundred emails a day; very large lists need a bulk email service.</p>
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl">Recent emails</h2>
        {!info.campaigns.length ? <p className="mt-3 text-sm text-ink/60">Nothing sent yet.</p> : (
          <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10 text-sm">
            {info.campaigns.map((c) => (
              <li key={c._id} className="py-3">
                <p className="font-semibold">{c.subject}</p>
                <p className="text-ink/60">{new Date(c.createdAt).toLocaleString()} · {STATUS[c.status] || c.status}</p>
                <p>{c.sent} of {c.total} sent{c.failed ? ` · ${c.failed} failed` : ''}</p>
                {c.errors?.[0] && <p className="mt-1 text-xs text-red-700">{c.errors[0]}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
