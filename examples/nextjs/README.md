# Log in with WhatsApp in Next.js (App Router)

Copy these files into a Next.js 13+ project that uses the App Router and the `@/` import alias:

```
lib/whatsapp.ts                          server helper: start and check a verification
lib/auth.ts                              your sign-in code goes here (find or create the user, set the session)
app/api/auth/whatsapp/start/route.ts     POST: returns the link and code for the button
app/api/auth/whatsapp/status/route.ts    GET: waits up to 20 seconds, then signs the user in
app/login/page.tsx                       a client page with the button
```

Add these to `.env.local`:

```
WAVERIFY_BASE_URL=https://authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
RAPIDAPI_KEY=your-key
RAPIDAPI_HOST=authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
```

Notes:

- The API key stays on the server. `lib/whatsapp.ts` is only imported from route handlers.
- The browser never decides that someone is verified. The `status` route asks the API and only then calls `signInOrCreate`.
- In a real app, keep the verification id in an httpOnly cookie or your own table, tied to the sign-in attempt, instead of passing it back and forth as a query value.
- On Vercel, a request that is held open for 20 seconds needs a function timeout of at least 25 seconds. Set `export const maxDuration = 30;` in `status/route.ts` if your plan allows it, or call `checkVerification(id, 5)` so each request holds for 5 seconds, and let the page ask again.
