'use client';
import { useState } from 'react';

type Started = { id: string; link: string; code: string; send_to: string };

export default function Login() {
  const [started, setStarted] = useState<Started | null>(null);
  const [message, setMessage] = useState('');

  async function begin() {
    setMessage('');
    const res = await fetch('/api/auth/whatsapp/start', { method: 'POST' });
    if (!res.ok) return setMessage('We could not start that. Please try again in a minute.');
    const v: Started = await res.json();
    setStarted(v);
    for (;;) {
      const r = await (await fetch(`/api/auth/whatsapp/status?id=${v.id}`)).json();
      if (r.status === 'verified') return (window.location.href = '/');
      if (r.status !== 'pending') {
        setStarted(null);
        return setMessage('That one timed out. Please start again.');
      }
      // "pending": the server held the call for up to 20 seconds, so ask again straight away.
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: '60px auto', padding: 20 }}>
      <h1>Log in with WhatsApp</h1>
      {!started ? (
        <button onClick={begin}>Continue with WhatsApp</button>
      ) : (
        <>
          <p>Tap the button, then press send in WhatsApp.</p>
          <p><a href={started.link} target="_blank" rel="noopener noreferrer">Open WhatsApp</a></p>
          <p>On a computer, send <strong>{started.code}</strong> to {started.send_to} from your phone.</p>
          <p>Waiting for your message...</p>
        </>
      )}
      {message && <p>{message}</p>}
    </main>
  );
}
