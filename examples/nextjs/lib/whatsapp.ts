// Server-side helper for "Log in with WhatsApp" (Authenticate Users with WhatsApp, No OTP).
// Import it from route handlers or server actions only. It uses your API key, so it must never reach the browser.
const BASE = (process.env.WAVERIFY_BASE_URL ?? '').replace(/\/$/, '');

const headers = (): Record<string, string> =>
  process.env.RAPIDAPI_KEY
    ? { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': process.env.RAPIDAPI_HOST ?? '' }
    : { 'X-API-Key': process.env.WAVERIFY_API_KEY ?? '' };

export type Verification = {
  id: string;
  status: 'pending' | 'verified' | 'expired';
  verified: boolean;
  code: string;
  link: string;
  send_to: string;
  expires_at: string;
  phone_number?: string;
};

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...headers(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.code ?? `HTTP ${res.status}`);
  return json as T;
}

/** Start a verification. `reference` is your own id for this attempt; `expectedPhone` limits who can complete it. */
export const startVerification = (reference: string, expectedPhone?: string) =>
  call<Verification>('POST', '/v1/verifications', { reference, ...(expectedPhone ? { expected_phone: expectedPhone } : {}) });

/** Ask whether it is verified. Holds the request open for up to `wait` seconds (0 to 20) while it is still pending. */
export const checkVerification = (id: string, wait = 20) =>
  call<Verification>('GET', `/v1/verifications/${encodeURIComponent(id)}?wait=${wait}`);
