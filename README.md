# Sign up and log in with WhatsApp: code samples

Working examples for the [Authenticate Users with WhatsApp (No OTP)](https://rapidapi.com/2sra3-2sra3-default/api/authenticate-users-with-whatsapp-no-otp). It lets people sign up or log in with WhatsApp, without an SMS code. Your user taps a link, WhatsApp opens with a message already typed, they press send from their own number, and you get that number back, confirmed by WhatsApp itself.

This is not a number checker. It doesn't tell you whether a number has a WhatsApp account, it proves the person in front of your form holds it. For a sign-up, create the account with the number you get back. For a login, sign in the account that has that number.

We built it at [2sra3](https://2sra3.com), where shop owners sign up and log in with their WhatsApp number and we check it through WhatsApp itself. The API is a separate product around the same idea. Guides: [all of them](https://verify.2sra3.com/guides/), [how it works, with code](https://verify.2sra3.com/guide/), [a WhatsApp alternative to SMS OTP codes](https://verify.2sra3.com/whatsapp-otp-alternative/), [how to add "Log in with WhatsApp" to your app](https://verify.2sra3.com/login-with-whatsapp-api/).

> **Beta.** The free plan is open now, and the paid plans open when the beta is over. If something doesn't work for you, open an issue here or write to 2sra3.automail@gmail.com and a person will look at it.

## How it works

1. **Register one number, once.** `POST /v1/number` returns a QR code. You scan it from WhatsApp, under Settings, Linked devices. That number is the one your users will message. Scanning another number later replaces it.
2. **Start a verification.** `POST /v1/verifications` gives you a `code` and a ready-made `link` (`https://wa.me/...`). Put the link behind a button.
3. **Ask if it is verified.** `GET /v1/verifications/{id}?wait=20` waits up to 20 seconds for the message and tells you `verified: true` with the number that sent it. If it comes back `pending`, call it again.

The number you get back is the one WhatsApp saw the message come from. It isn't something the user typed.

## Full sign-up and login examples

Each one is a small working app where people sign up or log in with WhatsApp, with a written walk-through.

| Stack | Code | Walk-through |
|---|---|---|
| Node.js, Express | [`examples/express`](examples/express) | [Log in with WhatsApp in Node.js and Express](https://verify.2sra3.com/nodejs-whatsapp-login/) |
| Python, Flask | [`examples/flask`](examples/flask) | [Log in with WhatsApp in Python and Flask](https://verify.2sra3.com/python-whatsapp-login/) |
| Next.js (App Router) | [`examples/nextjs`](examples/nextjs) | [Log in with WhatsApp in Next.js](https://verify.2sra3.com/nextjs-whatsapp-login/) |
| PHP (works the same in Laravel and WordPress) | [`examples/php-login`](examples/php-login) | [Log in with WhatsApp in PHP](https://verify.2sra3.com/php-whatsapp-login/) |
| n8n (and Make, Zapier, Bubble, FlutterFlow) | [`examples/n8n`](examples/n8n) | [Log in with WhatsApp, no code](https://verify.2sra3.com/n8n-whatsapp-login/) |

The Express and Flask apps were tested against a local stand-in for the API. The Next.js, PHP and n8n files are written to the same two calls but have not been run in a full app yet, so tell us if something doesn't fit your setup.

## Run a command-line sample

Each sample uses plain `fetch` / `requests` / `curl`, with no dependencies.

You need a RapidAPI key from the listing page. Then:

```bash
export WAVERIFY_BASE_URL=https://authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
export RAPIDAPI_KEY=your-key
export RAPIDAPI_HOST=authenticate-users-with-whatsapp-no-otp.p.rapidapi.com

# Node 18+
node examples/node/verify.mjs register   # writes qr.png: scan it once
node examples/node/verify.mjs verify     # prints the link, waits until it's verified

# Python 3
python examples/python/verify.py register
python examples/python/verify.py verify

# PHP 8
php examples/php/verify.php register
php examples/php/verify.php verify
```

There is also a Postman collection in `examples/postman`, and the full OpenAPI description in `openapi.yaml`.

## Things worth knowing

- Use a number that is only for this. A cheap spare SIM is fine. It is linked as a quiet extra device, it never sends anything, and it only looks for the code. The text of messages isn't stored.
- The person being verified has to press send themselves, so nobody can be verified behind their back.
- A code works once and lasts 10 minutes unless you change it (1 to 30 minutes).
- It proves someone controls that WhatsApp number right now. It isn't an ID check.
- It uses WhatsApp's linked-devices feature, not the official Business API, so WhatsApp could change how that behaves. We aren't affiliated with or endorsed by WhatsApp or Meta.

Questions, or a number that won't link? Write to 2sra3.automail@gmail.com or message us through the marketplace.

## License

MIT. See `LICENSE`.
