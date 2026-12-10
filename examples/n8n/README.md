# Log in with WhatsApp in n8n

`whatsapp-login.workflow.json` has two small flows that use the *Authenticate Users with WhatsApp (No OTP)* API:

1. **Start** (webhook `POST /webhook/whatsapp-start`): creates a verification and answers with the `link` and `code`.
2. **Status** (webhook `GET /webhook/whatsapp-status?id=ver_...`): asks whether it is verified. The HTTP Request node holds the call for up to 20 seconds, so your page can ask again straight away.

To use it: in n8n choose *Import from file*, then put your RapidAPI key into the two HTTP Request nodes (better still, move it to a Header Auth credential). Add your own step after the second node, for example create the user or send them a welcome message.

If the import gives you trouble, the step-by-step version with the exact node settings is here: https://verify.2sra3.com/n8n-whatsapp-login/
