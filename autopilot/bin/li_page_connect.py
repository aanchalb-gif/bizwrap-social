#!/usr/bin/env python3
"""Connect the BizWrap India LinkedIn company Page (org 145509288) to the "BizWrap Page Publisher" app.

Needs LIP_CLIENT_SECRET in ~/.bizwrap-instagram/config.env (saved by save_li_page_dialog.sh).
The app's Auth tab must list http://localhost:8765/callback as a redirect URL.
Opens LinkedIn's consent page, catches the redirect, swaps the code for a key and saves it.
Nothing secret is printed.
"""
import http.server, json, os, secrets, sys, subprocess, urllib.parse, urllib.request, datetime, threading

sys.path.insert(0, os.path.dirname(__file__))
import ig_publish as p  # noqa: E402

CLIENT_ID = "77vnpx0jg6zbtg"            # BizWrap Page Publisher (public id, not a secret)
ORG_URN = "urn:li:organization:145509288"
REDIRECT = "http://localhost:8765/callback"
SCOPES = "w_organization_social r_organization_social"


def main():
    cfg = p.load_cfg()
    cid, secret = cfg.get("LIP_CLIENT_ID") or CLIENT_ID, cfg.get("LIP_CLIENT_SECRET")
    if not secret:
        sys.exit("LIP_CLIENT_SECRET missing - run save_li_page_dialog.sh first")
    state = secrets.token_urlsafe(16)
    url = "https://www.linkedin.com/oauth/v2/authorization?" + urllib.parse.urlencode(
        {"response_type": "code", "client_id": cid, "redirect_uri": REDIRECT, "state": state, "scope": SCOPES})
    result = {}

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if q.get("state", [""])[0] == state and "code" in q:
                result["code"] = q["code"][0]
                msg = "LinkedIn Page connected to BizWrap Page Publisher. You can close this tab."
            else:
                result["error"] = q.get("error_description", q.get("error", ["unknown"]))[0]
                msg = "LinkedIn Page did not connect: " + result["error"]
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(f"<h2 style='font-family:sans-serif'>{msg}</h2>".encode())
            threading.Thread(target=srv.shutdown).start()

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(("127.0.0.1", 8765), H)
    subprocess.run(["open", url])
    print("Waiting for you to click Allow in the browser...")
    srv.serve_forever()
    if "code" not in result:
        sys.exit("Not connected: " + result.get("error", "?"))
    data = urllib.parse.urlencode({"grant_type": "authorization_code", "code": result["code"],
                                   "redirect_uri": REDIRECT, "client_id": cid, "client_secret": secret}).encode()
    try:
        tok = json.loads(urllib.request.urlopen(urllib.request.Request(
            "https://www.linkedin.com/oauth/v2/accessToken", data=data), timeout=60).read())
    except urllib.error.HTTPError as e:
        sys.exit(f"LinkedIn refused the key exchange ({e.code}): {e.read().decode(errors='replace')[:300]}")
    at = tok["access_token"]
    # Check this key may post for the Page (the signed-in person must be a Page admin).
    acl_url = ("https://api.linkedin.com/rest/organizationAcls?q=roleAssignee&state=APPROVED")
    try:
        acl = json.loads(urllib.request.urlopen(urllib.request.Request(acl_url, headers={
            "Authorization": f"Bearer {at}", "LinkedIn-Version": p.LI_VERSION,
            "X-Restli-Protocol-Version": "2.0.0"}), timeout=60).read())
        orgs = {e.get("organization") for e in acl.get("elements", [])}
        if orgs and ORG_URN not in orgs:
            print("Warning: this LinkedIn login is not an admin of the BizWrap India Page:", ", ".join(sorted(o for o in orgs if o)))
    except Exception as e:  # noqa: BLE001 - the check is advisory
        print("(Could not check Page admin role:", str(e)[:120], ")")
    exp = datetime.datetime.now(p.IST) + datetime.timedelta(seconds=int(tok.get("expires_in", 5184000)))
    p.save_cfg_value("LIP_ACCESS_TOKEN", at)
    p.save_cfg_value("LIP_ORG_URN", ORG_URN)
    p.save_cfg_value("LIP_EXPIRES_AT", exp.isoformat(timespec="seconds"))
    if tok.get("refresh_token"):
        p.save_cfg_value("LIP_REFRESH_TOKEN", tok["refresh_token"])
    p.log(f"LinkedIn Page connected (key valid until {exp:%d %b %Y}).")
    print(f"Connected: BizWrap India Page. Key valid until {exp:%d %b %Y}.")


if __name__ == "__main__":
    main()
