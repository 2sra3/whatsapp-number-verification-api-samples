# Log in with WhatsApp in plain PHP

Three files, PHP 7.4+ with the curl extension, no framework:

- `waverify.php`: one helper that calls the API, and a tiny file-based user store you replace with your own table.
- `start.php`: creates a verification and returns the `link` and `code` for your button.
- `status.php`: waits up to 20 seconds for the message, then signs the user in (or says there is no account yet).

Set the environment, serve the folder, and call the two endpoints from your page:

```bash
export WAVERIFY_BASE_URL=https://authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
export RAPIDAPI_KEY=your-key
export RAPIDAPI_HOST=authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
php -S localhost:8000
```

The page logic is the same as in the [Express sample](../express/public/index.html): `POST /start.php`, show the link, then `GET /status.php` again and again until the status is `verified`.

Laravel and WordPress follow the same two calls: start a verification in one route, check it in another, and sign the user in with the number you get back.
