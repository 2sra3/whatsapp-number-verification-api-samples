"""Sign up and log in with WhatsApp in Flask. No OTP, no SMS.

The user taps a link, WhatsApp opens with a message already typed, they press send, and this server gets
back the number WhatsApp confirmed. That number is what we sign them in with.

    pip install -r requirements.txt
    flask --app app run            then open http://localhost:5000

Environment (same as the other samples):
    WAVERIFY_BASE_URL   https://authenticate-users-with-whatsapp-no-otp.p.rapidapi.com
    RAPIDAPI_KEY + RAPIDAPI_HOST    when you subscribed through RapidAPI
    WAVERIFY_API_KEY                when you have a direct key
    SECRET_KEY                      signs the session cookie (set your own)

Users and attempts live in memory so the sample stays short. Use your own database.
"""
import os
import secrets
from datetime import datetime

import requests
from flask import Flask, jsonify, request, session

BASE = os.environ.get("WAVERIFY_BASE_URL", "").rstrip("/")
if not BASE:
    raise SystemExit("Set WAVERIFY_BASE_URL")

if os.environ.get("RAPIDAPI_KEY"):
    AUTH = {"X-RapidAPI-Key": os.environ["RAPIDAPI_KEY"], "X-RapidAPI-Host": os.environ.get("RAPIDAPI_HOST", "")}
else:
    AUTH = {"X-API-Key": os.environ.get("WAVERIFY_API_KEY", "")}

app = Flask(__name__, static_folder="static", static_url_path="")
app.secret_key = os.environ.get("SECRET_KEY", secrets.token_hex(32))

users = {}     # phone -> {"phone": ..., "created_at": ...}
attempts = {}  # attempt id -> {"verification_id": ..., "mode": ...}


class ApiError(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status, self.code = status, code


def api(method, path, body=None):
    res = requests.request(method, BASE + path, headers=AUTH, json=body, timeout=30)
    data = res.json() if res.content else {}
    if not res.ok:
        raise ApiError(res.status_code, (data.get("error") or {}).get("code", "verification_unavailable"))
    return data


@app.get("/")
def index():
    return app.send_static_file("index.html")


# 1) The user taps "Sign up with WhatsApp" or "Log in with WhatsApp".
@app.post("/auth/whatsapp/start")
def start():
    body = request.get_json(silent=True) or {}
    mode = "login" if body.get("mode") == "login" else "signup"
    attempt_id = secrets.token_hex(16)
    payload = {"reference": attempt_id}  # your own id; it comes back on the verification
    if body.get("phone"):
        payload["expected_phone"] = body["phone"]  # only that number can complete it
    try:
        v = api("POST", "/v1/verifications", payload)
    except ApiError as err:
        return jsonify(error=err.code), 503 if err.status == 409 else 502
    attempts[attempt_id] = {"verification_id": v["id"], "mode": mode}
    return jsonify(attempt=attempt_id, link=v["link"], code=v["code"], send_to=v["send_to"])


# 2) The page asks "is it done yet?". The call is held open up to 20 seconds, so the page does not hammer the server.
@app.get("/auth/whatsapp/status")
def status():
    attempt_id = request.args.get("attempt", "")
    attempt = attempts.get(attempt_id)
    if not attempt:
        return jsonify(status="unknown_attempt"), 404
    try:
        # Always ask the API from the server. Never accept "it is verified" from the browser.
        r = api("GET", f"/v1/verifications/{attempt['verification_id']}?wait=20")
    except ApiError as err:
        return jsonify(status="error", error=err.code), 502
    if r.get("status") == "expired":
        attempts.pop(attempt_id, None)
        return jsonify(status="expired")
    if not r.get("verified"):
        return jsonify(status="pending")

    attempts.pop(attempt_id, None)  # an attempt finishes once
    phone = r["phone_number"]
    if attempt["mode"] == "login" and phone not in users:
        return jsonify(status="no_account", phone=phone)
    users.setdefault(phone, {"phone": phone, "created_at": datetime.utcnow().isoformat()})
    session["phone"] = phone
    return jsonify(status="verified", phone=phone)


@app.get("/me")
def me():
    phone = session.get("phone")
    if not phone:
        return jsonify(signed_in=False), 401
    return jsonify(signed_in=True, phone=phone)


@app.post("/logout")
def logout():
    session.clear()
    return jsonify(signed_in=False)
