// Authenticate Users with WhatsApp (No OTP): end-to-end example (Node 18+, no dependencies).
//
//   node verify.mjs register              register your number (writes qr.png, scan it from WhatsApp > Linked devices)
//   node verify.mjs verify [+2010...]     create a verification, print the link, wait until it is verified
//
// Configuration (environment):
//   WAVERIFY_BASE_URL   RapidAPI:  https://<your-rapidapi-host>.p.rapidapi.com    Direct: the API origin
//   RAPIDAPI_KEY + RAPIDAPI_HOST          when you subscribed through RapidAPI
//   WAVERIFY_API_KEY                      when you have a direct key
import { writeFileSync } from 'node:fs';

const BASE = (process.env.WAVERIFY_BASE_URL || '').replace(/\/$/, '');
if (!BASE) throw new Error('Set WAVERIFY_BASE_URL');

const auth = process.env.RAPIDAPI_KEY
  ? { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': process.env.RAPIDAPI_HOST }
  : { 'X-API-Key': process.env.WAVERIFY_API_KEY };

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...auth, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${json.error?.code ?? ''} ${json.error?.message ?? ''}`.trim());
  return json;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function register() {
  let state = await call('POST', '/v1/number');
  let lastQr = '';
  const deadline = Date.now() + 150_000;
  while (Date.now() < deadline) {
    const qr = state.registration?.qr;
    if (qr && qr.payload !== lastQr) {
      lastQr = qr.payload;
      writeFileSync('qr.png', Buffer.from(qr.png_data_uri.split(',')[1], 'base64'));
      console.log('Open qr.png and scan it: WhatsApp > Settings > Linked devices > Link a device');
    }
    if (state.status === 'connected') {
      console.log(`Connected: ${state.number}`);
      return;
    }
    if (['failed', 'expired', 'canceled'].includes(state.registration?.status)) {
      throw new Error(`Registration ${state.registration.status}: ${state.registration.failure_message ?? 'run it again'}`);
    }
    await sleep(2000);
    state = await call('GET', '/v1/number');
  }
  throw new Error('The QR expired before it was scanned. Run it again.');
}

async function verify(expectedPhone) {
  const v = await call('POST', '/v1/verifications', {
    reference: 'demo-user-1',
    ...(expectedPhone ? { expected_phone: expectedPhone } : {}),
  });
  console.log(`Send this message from the phone you want to verify:\n  ${v.link}\n  (or send "${v.message}" to ${v.send_to})`);

  while (true) {
    // wait=20 holds the request open until the message arrives, so this loop makes one or two calls, not one every 2 seconds.
    const r = await call('GET', `/v1/verifications/${v.id}?wait=20`);
    if (r.verified) return console.log(`Verified: ${r.phone_number} at ${r.verified_at}`);
    if (r.status === 'expired') return console.log('Expired before the message arrived.');
  }
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'register') await register();
  else if (cmd === 'verify') await verify(arg);
  else console.log('Usage: node verify.mjs register | verify [expected_phone]');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
