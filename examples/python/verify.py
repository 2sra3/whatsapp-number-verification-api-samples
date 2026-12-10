"""Authenticate Users with WhatsApp (No OTP): end-to-end example (Python 3.8+, needs `pip install requests`).

    python verify.py register            register your number (writes qr.png, scan it from WhatsApp > Linked devices)
    python verify.py verify [+2010...]   create a verification, print the link, wait until it is verified

Environment:
    WAVERIFY_BASE_URL   RapidAPI: https://<your-rapidapi-host>.p.rapidapi.com    Direct: the API origin
    RAPIDAPI_KEY + RAPIDAPI_HOST         when you subscribed through RapidAPI
    WAVERIFY_API_KEY                     when you have a direct key
"""
import base64
import os
import sys
import time

import requests

BASE = os.environ.get("WAVERIFY_BASE_URL", "").rstrip("/")
if not BASE:
    sys.exit("Set WAVERIFY_BASE_URL")

if os.environ.get("RAPIDAPI_KEY"):
    AUTH = {"X-RapidAPI-Key": os.environ["RAPIDAPI_KEY"], "X-RapidAPI-Host": os.environ.get("RAPIDAPI_HOST", "")}
else:
    AUTH = {"X-API-Key": os.environ.get("WAVERIFY_API_KEY", "")}


def call(method, path, body=None):
    res = requests.request(method, BASE + path, headers=AUTH, json=body, timeout=30)
    data = res.json() if res.content else {}
    if not res.ok:
        err = data.get("error", {})
        raise RuntimeError(f"{method} {path} -> {res.status_code} {err.get('code', '')} {err.get('message', '')}".strip())
    return data


def register():
    state = call("POST", "/v1/number")
    last_qr = ""
    deadline = time.time() + 150
    while time.time() < deadline:
        qr = (state.get("registration") or {}).get("qr")
        if qr and qr["payload"] != last_qr:
            last_qr = qr["payload"]
            with open("qr.png", "wb") as f:
                f.write(base64.b64decode(qr["png_data_uri"].split(",", 1)[1]))
            print("Open qr.png and scan it: WhatsApp > Settings > Linked devices > Link a device")
        if state["status"] == "connected":
            print("Connected:", state["number"])
            return
        reg = state.get("registration") or {}
        if reg.get("status") in ("failed", "expired", "canceled"):
            raise RuntimeError(f"Registration {reg['status']}: {reg.get('failure_message', 'run it again')}")
        time.sleep(2)
        state = call("GET", "/v1/number")
    raise RuntimeError("The QR expired before it was scanned. Run it again.")


def verify(expected_phone=None):
    body = {"reference": "demo-user-1"}
    if expected_phone:
        body["expected_phone"] = expected_phone
    v = call("POST", "/v1/verifications", body)
    print(f"Send this message from the phone you want to verify:\n  {v['link']}")
    print(f"  (or send \"{v['message']}\" to {v['send_to']})")
    while True:
        # wait=20 holds the request open until the message arrives, so this loop makes one or two calls, not one every 2 seconds.
        r = call("GET", f"/v1/verifications/{v['id']}?wait=20")
        if r["verified"]:
            print("Verified:", r["phone_number"], "at", r["verified_at"])
            return
        if r["status"] == "expired":
            print("Expired before the message arrived.")
            return


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "register":
        register()
    elif cmd == "verify":
        verify(sys.argv[2] if len(sys.argv) > 2 else None)
    else:
        print("Usage: python verify.py register | verify [expected_phone]")
