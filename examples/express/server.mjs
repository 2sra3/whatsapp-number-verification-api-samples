// Sign up and log in with WhatsApp in Express. No OTP, no SMS.
// The user taps a link, WhatsApp opens with a message already typed, they press send, and this server
// gets back the number WhatsApp confirmed. That number is what we sign them in with.
//
//   npm install && npm start       then open http://localhost:3000
//
// Environment (same as the other samples):
//   WAVERIFY_BASE_URL   https://authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
//   RAPIDAPI_KEY + RAPIDAPI_HOST    when you subscribed through RapidAPI
//   WAVERIFY_API_KEY                when you have a direct key
//
// Users and sessions live in memory so the sample stays short. Use your own database and session store.
import express from 'express';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.WAVERIFY_BASE_URL || '').replace(/\/$/, '');
if (!BASE) throw new Error('Set WAVERIFY_BASE_URL');
const auth = process.env.RAPIDAPI_KEY
  ? { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': process.env.RAPIDAPI_HOST }
  : { 'X-API-Key': process.env.WAVERIFY_API_KEY };

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...auth, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error?.message || `HTTP ${res.status}`), { status: res.status, code: json.error?.code });
  return json;
}

const users = new Map();     // phone -> { phone, createdAt }
const sessions = new Map();  // session id -> phone
const attempts = new Map();  // attempt id -> { verificationId, mode, expiresAt }

const app = express();
app.use(express.json());
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));

const cookie = (req, name) => (req.headers.cookie || '').split('; ').map((c) => c.split('=')).find(([k]) => k === name)?.[1];

// 1) The user taps "Sign up with WhatsApp" or "Log in with WhatsApp".
app.post('/auth/whatsapp/start', async (req, res) => {
  const mode = req.body?.mode === 'login' ? 'login' : 'signup';
  const attemptId = randomBytes(16).toString('hex');
  try {
    const v = await api('POST', '/v1/verifications', {
      reference: attemptId, // your own id; it comes back on the verification
      ...(req.body?.phone ? { expected_phone: req.body.phone } : {}), // only that number can complete it
    });
    attempts.set(attemptId, { verificationId: v.id, mode, expiresAt: Date.parse(v.expires_at) });
    res.json({ attempt: attemptId, link: v.link, code: v.code, send_to: v.send_to });
  } catch (err) {
    res.status(err.status === 409 ? 503 : 502).json({ error: err.code || 'verification_unavailable' });
  }
});

// 2) The page asks "is it done yet?". The call is held open up to 20 seconds, so the page does not hammer the server.
app.get('/auth/whatsapp/status', async (req, res) => {
  const attempt = attempts.get(String(req.query.attempt));
  if (!attempt) return res.status(404).json({ status: 'unknown_attempt' });
  try {
    // Always ask the API from the server. Never accept "it is verified" from the browser.
    const r = await api('GET', `/v1/verifications/${attempt.verificationId}?wait=20`);
    if (r.status === 'expired') { attempts.delete(String(req.query.attempt)); return res.json({ status: 'expired' }); }
    if (!r.verified) return res.json({ status: 'pending' });

    attempts.delete(String(req.query.attempt)); // an attempt finishes once
    const phone = r.phone_number;
    if (attempt.mode === 'login' && !users.has(phone)) return res.json({ status: 'no_account', phone });
    if (!users.has(phone)) users.set(phone, { phone, createdAt: new Date().toISOString() });

    const sid = randomBytes(24).toString('hex');
    sessions.set(sid, phone);
    res.setHeader('Set-Cookie', `sid=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`);
    res.json({ status: 'verified', phone });
  } catch (err) {
    res.status(502).json({ status: 'error', error: err.code || 'verification_unavailable' });
  }
});

app.get('/me', (req, res) => {
  const phone = sessions.get(cookie(req, 'sid'));
  if (!phone) return res.status(401).json({ signed_in: false });
  res.json({ signed_in: true, phone });
});

app.post('/logout', (req, res) => {
  sessions.delete(cookie(req, 'sid'));
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; Max-Age=0').json({ signed_in: false });
});

app.listen(process.env.PORT || 3000, () => console.log('Open http://localhost:' + (process.env.PORT || 3000)));
