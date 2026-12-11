#!/usr/bin/env python3
"""BizWrap India - free Instagram auto-publisher.

Uses Instagram's official API (Instagram API with Instagram Login), free of charge.
Media stays on this Mac and is uploaded directly to each platform at posting time (no web hosting, no Netlify).

Commands
  check                 verify the access token and show the connected account
  stage <item.json>     convert images to JPEG, upload them to the hosting site, add to the queue
  run                   publish every queued item whose time has come (launchd runs this every 10 min)
  refresh               renew the 60-day access token (run automatically by `run` when due)
  status                list the queue

Files (all under ~/.bizwrap-instagram)
  config.env            IG_ACCESS_TOKEN=..., FB_PAGE_ID/FB_PAGE_TOKEN, LI_...  (written by the owner)
  queue/*.json          one file per post or story
  media/                staged JPEGs / MP4s, kept on this Mac (no web hosting: Netlify retired 28 Nov 2026)
  logs/publish.log      everything that happened
  PAUSED                if this file exists, nothing is published
"""
import json, re, os, sys, time, socket, subprocess, shutil, datetime, urllib.request, urllib.parse, urllib.error

# Cloud (GitHub Actions) sets BIZWRAP_HOME to the repo's autopilot/ folder and passes the keys as
# environment variables (GitHub secrets). On the Mac it falls back to ~/.bizwrap-instagram + config.env.
HOME = os.environ.get("BIZWRAP_HOME") or os.path.expanduser("~/.bizwrap-instagram")
CLOUD = bool(os.environ.get("BIZWRAP_CLOUD"))
ALERTS = []
SECRET_KEYS = ("IG_ACCESS_TOKEN", "IG_USER_ID", "API_BASE", "FB_PAGE_ID", "FB_PAGE_TOKEN",
               "LI_ACCESS_TOKEN", "LI_MEMBER_URN", "LI_EXPIRES_AT", "TOKEN_REFRESHED_AT",
               "LIP_ACCESS_TOKEN", "LIP_ORG_URN", "LIP_EXPIRES_AT")
CFG = os.path.join(HOME, "config.env")
QUEUE = os.path.join(HOME, "queue")
HOST_DIR = os.path.join(HOME, "hosting")
LOG = os.path.join(HOME, "logs", "publish.log")
MEDIA_DIR = os.path.join(HOME, "media")
VIDEO_EXT = (".mp4", ".mov")
API = "https://graph.instagram.com/v24.0"
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
MAX_TRIES = 3


def log(msg):
    line = f"{datetime.datetime.now(IST):%Y-%m-%d %H:%M:%S} IST  {msg}"
    print(line)
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    with open(LOG, "a") as f:
        f.write(line + "\n")


def notify(title, msg):
    if CLOUD:  # no Mac pop-ups in the cloud: fail the GitHub run so GitHub e-mails the owner
        ALERTS.append(f"{title}: {msg}")
        print(f"::error title={title}::{msg}")
        return
    try:
        subprocess.run(["/usr/bin/osascript", "-e",
                        f'display notification {json.dumps(msg)} with title {json.dumps(title)}'],
                       timeout=10)
    except Exception:
        pass


def load_cfg():
    cfg = {}
    if os.path.exists(CFG):
        for raw in open(CFG):
            raw = raw.strip()
            if raw and not raw.startswith("#") and "=" in raw:
                k, v = raw.split("=", 1)
                cfg[k.strip()] = v.strip().strip('"').strip("'")
    for k in SECRET_KEYS:
        if os.environ.get(k):
            cfg[k] = os.environ[k]
    return cfg


def save_cfg_value(key, value):
    if CLOUD:  # keys live in GitHub secrets; never write them into the repo
        return
    lines, found = [], False
    if os.path.exists(CFG):
        for raw in open(CFG):
            if raw.split("=", 1)[0].strip() == key:
                lines.append(f"{key}={value}\n"); found = True
            else:
                lines.append(raw if raw.endswith("\n") else raw + "\n")
    if not found:
        lines.append(f"{key}={value}\n")
    tmp = CFG + ".tmp"
    with open(tmp, "w") as f:
        f.writelines(lines)
    os.chmod(tmp, 0o600)
    os.replace(tmp, CFG)


class ApiError(Exception):
    pass


def call(method, path, token, params=None, base=None, retry=True):
    base = base or API
    params = dict(params or {})
    params["access_token"] = token
    url = path if path.startswith("http") else f"{base}/{path.lstrip('/')}"
    data = None
    if method == "GET":
        url += "?" + urllib.parse.urlencode(params)
    else:
        data = urllib.parse.urlencode(params).encode()
    # 3 Dec 2026: Instagram often took >60 s to answer, so posts failed with "read operation timed out".
    # Wait up to 180 s and retry network timeouts twice. retry=False for calls that must not repeat (media_publish).
    for attempt in range(3 if retry else 1):
        req = urllib.request.Request(url, data=data, method=method)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            raise _http_error(e)
        except (TimeoutError, socket.timeout, urllib.error.URLError, ConnectionError) as e:
            if attempt == (2 if retry else 0):
                raise ApiError(f"network: {getattr(e, 'reason', e)}")
            time.sleep(10 * (attempt + 1))
    raise ApiError("network: no response")


def _http_error(e):
    body = e.read().decode(errors="replace")
    try:
        err = json.loads(body).get("error", {})
        return ApiError(f"{err.get('message', body)} (code {err.get('code')}, sub {err.get('error_subcode')})")
    except ValueError:
        return ApiError(f"HTTP {e.code}: {body[:300]}")


def is_video(u):
    return u.lower().endswith(VIDEO_EXT)


def local_file(u):
    """All media lives on this Mac. Older queue items carry old media-host URLs: map them to the local copy."""
    if u.startswith("file://"):
        return urllib.parse.unquote(u[7:])
    if u.startswith("/") and os.path.exists(u):
        return u
    name = u.rsplit("/", 1)[-1]
    for d in (MEDIA_DIR, os.path.join(HOST_DIR, "m")):
        if os.path.exists(os.path.join(d, name)):
            return os.path.join(d, name)
    raise ApiError(f"no local copy of {u}")


def multipart(url, fields, file_path, file_field="source", timeout=900):
    """POST form fields + one file straight from disk (Facebook Graph uploads)."""
    import uuid, mimetypes
    b = "----bizwrap" + uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    ctype = mimetypes.guess_type(file_path)[0] or "application/octet-stream"
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{file_field}"; filename="{os.path.basename(file_path)}"\r\n'
                 f"Content-Type: {ctype}\r\n\r\n".encode())
    parts.append(open(file_path, "rb").read())
    parts.append(f"\r\n--{b}--\r\n".encode())
    req = urllib.request.Request(url, data=b"".join(parts), method="POST",
                                 headers={"Content-Type": f"multipart/form-data; boundary={b}"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        raise _http_error(e)


def token_or_die(cfg):
    tok = cfg.get("IG_ACCESS_TOKEN", "")
    if not tok:
        log("No IG_ACCESS_TOKEN in config.env - nothing can be published.")
        sys.exit(2)
    return tok


FB_API = "https://graph.facebook.com/v24.0"
KNOWN_IG_ID = "17841461647455248"  # @bizwrapindia


def pick_api(cfg):
    """Instagram-login keys use graph.instagram.com; Facebook/system-user keys use graph.facebook.com."""
    global API
    if cfg.get("API_BASE"):
        API = cfg["API_BASE"]
    return API


def me(tok):
    global API
    try:
        r = call("GET", "me", tok, {"fields": "user_id,username,account_type"}, base=API)
        if "user_id" in r:
            return r
    except ApiError:
        pass
    # Fall back to the Facebook Graph API with the known Instagram business account id
    r = call("GET", KNOWN_IG_ID, tok, {"fields": "id,username"}, base=FB_API)
    API = FB_API
    save_cfg_value("API_BASE", FB_API)
    return {"user_id": r["id"], "username": r.get("username"), "account_type": "BUSINESS (via Facebook API)"}


# ---------------------------------------------------------------- refresh
def refresh(cfg, force=False):
    tok = token_or_die(cfg)
    if cfg.get("API_BASE", "").startswith("https://graph.facebook.com"):
        return  # system-user keys never expire
    last = cfg.get("TOKEN_REFRESHED_AT")
    if not force and last:
        try:
            age = (datetime.datetime.now(IST) - datetime.datetime.fromisoformat(last)).days
            if age < 20:
                return
        except ValueError:
            pass
    try:
        r = call("GET", "https://graph.instagram.com/refresh_access_token", tok,
                 {"grant_type": "ig_refresh_token"})
        save_cfg_value("IG_ACCESS_TOKEN", r["access_token"])
        save_cfg_value("TOKEN_REFRESHED_AT", datetime.datetime.now(IST).isoformat(timespec="seconds"))
        log(f"Access token renewed (valid ~{int(r.get('expires_in', 0)) // 86400} days).")
    except ApiError as e:
        log(f"Token renewal failed: {e}")
        notify("BizWrap Instagram", "Access token renewal failed - see ~/.bizwrap-instagram/logs/publish.log")


# ---------------------------------------------------------------- stage
def to_jpeg(src, dst, width):
    if not os.path.exists("/usr/bin/sips"):  # Linux cloud: Pillow instead of macOS sips
        from PIL import Image
        im = Image.open(src).convert("RGB")
        if im.width != width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(dst, "JPEG", quality=92)
        return
    subprocess.run(["/usr/bin/sips", "-s", "format", "jpeg", "-s", "formatOptions", "92",
                    "--resampleWidth", str(width), src, "--out", dst],
                   check=True, capture_output=True)


def stage(item_path):
    """Copy the day's media into ~/.bizwrap-instagram/media and queue it. Nothing is uploaded until posting time."""
    item = json.load(open(item_path))
    for k in ("id", "type", "publish_at", "media"):
        if k not in item:
            sys.exit(f"item is missing '{k}'")
    if item["type"] not in ("feed", "carousel", "story", "reel"):
        sys.exit("type must be feed | carousel | story | reel")
    when = datetime.datetime.fromisoformat(item["publish_at"])
    if when.tzinfo is None:
        sys.exit("publish_at needs a timezone, e.g. 2026-11-25T13:00:00+05:30")
    if when < datetime.datetime.now(IST):
        sys.exit("publish_at is in the past")
    if item["type"] == "carousel" and not 2 <= len(item["media"]) <= 10:
        sys.exit("carousel needs 2-10 images")
    os.makedirs(MEDIA_DIR, exist_ok=True)
    paths = []
    for i, src in enumerate(item["media"]):
        src = os.path.expanduser(src)
        if not os.path.exists(src):
            sys.exit(f"missing media file: {src}")
        ext = os.path.splitext(src)[1].lower()
        if ext in VIDEO_EXT:
            dst = os.path.join(MEDIA_DIR, f"{item['id']}-{i + 1}{ext}")
            shutil.copy(src, dst)
        else:
            dst = os.path.join(MEDIA_DIR, f"{item['id']}-{i + 1}.jpg")
            to_jpeg(src, dst, 1080)
        paths.append(dst)
    if item["type"] == "reel":
        # owner, 2 Dec 2026: every reel needs a designed cover (never the blank first frame).
        cov = item.get("cover")
        if not cov:
            m0 = os.path.expanduser(item["media"][0])
            for suf in ("-reel-voice.mp4", "-reel.mp4"):
                if m0.endswith(suf) and os.path.exists(m0[:-len(suf)] + "-reel-cover.png"):
                    cov = m0[:-len(suf)] + "-reel-cover.png"
                    break
        if not cov or not os.path.exists(os.path.expanduser(cov)):
            sys.exit("reel needs a cover image: add \"cover\": \"<...-reel-cover.png>\" to the item")
        cdst = os.path.join(MEDIA_DIR, f"{item['id']}-cover.jpg")
        to_jpeg(os.path.expanduser(cov), cdst, 1080)
        item["cover_path"] = cdst
    item.update({"media_urls": paths, "status": "queued", "tries": 0,
                 "staged_at": datetime.datetime.now(IST).isoformat(timespec="seconds")})
    os.makedirs(QUEUE, exist_ok=True)
    out = os.path.join(QUEUE, f"{item['id']}.json")
    json.dump(item, open(out, "w"), indent=2, ensure_ascii=False)
    log(f"Queued {item['id']} ({item['type']}) for {item['publish_at']}: {len(paths)} file(s) kept locally")
    print(out)


# ---------------------------------------------------------------- publish
def wait_ready(cid, tok, secs=300):
    end = time.time() + secs
    while time.time() < end:
        s = call("GET", cid, tok, {"fields": "status_code,status"})
        code = s.get("status_code")
        if code in ("FINISHED", "PUBLISHED"):
            return
        if code in ("ERROR", "EXPIRED"):
            raise ApiError(f"container {cid} {code}: {s.get('status')}")
        time.sleep(5)
    raise ApiError(f"container {cid} not ready after {secs}s")


def create(uid, tok, params):
    try:
        return call("POST", f"{uid}/media", tok, params)["id"]
    except ApiError as e:
        if "alt_text" in params and "alt_text" in str(e).lower():
            params = {k: v for k, v in params.items() if k != "alt_text"}
            return call("POST", f"{uid}/media", tok, params)["id"]
        raise


def fb_upload_photo(page, ptok, path, published, caption=None):
    f = {"access_token": ptok, "published": "true" if published else "false"}
    if caption:
        f["caption"] = caption
    return multipart(f"{FB_API}/{page}/photos", f, path)


def ig_image_url(path, temp):
    """Instagram only takes images by URL. Upload the JPEG to the Facebook Page as a hidden (unpublished)
    photo and hand Instagram Facebook's own CDN link. No third-party hosting, no cost."""
    cfg = load_cfg()
    page, ptok = cfg.get("FB_PAGE_ID"), cfg.get("FB_PAGE_TOKEN")
    if not page or not ptok:
        raise ApiError("Instagram images need FB_PAGE_ID / FB_PAGE_TOKEN (hidden Page photo upload)")
    fid = fb_upload_photo(page, ptok, path, published=False)["id"]
    temp.append((fid, ptok))
    imgs = call("GET", fid, ptok, {"fields": "images"}, base=FB_API).get("images", [])
    if not imgs:
        raise ApiError("Facebook returned no image link for the hidden photo")
    return max(imgs, key=lambda x: x.get("width", 0))["source"]


def ig_video(uid, tok, path, params):
    """Create a video container and upload the MP4 straight from disk (resumable upload)."""
    p = dict(params, upload_type="resumable")
    r = call("POST", f"{uid}/media", tok, p)
    cid = r["id"]
    uri = r.get("uri") or f"https://rupload.facebook.com/ig-api-upload/v24.0/{cid}"
    data = open(path, "rb").read()
    req = urllib.request.Request(uri, data=data, method="POST",
                                 headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(len(data))})
    try:
        with urllib.request.urlopen(req, timeout=900) as resp:
            out = json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raise _http_error(e)
    if out.get("success") is False:
        raise ApiError(f"Instagram video upload failed: {out}")
    return cid


def _live_media_id(uid, tok, cid, started, checks=12):
    """After media_publish failed or timed out, check whether Instagram posted the container anyway."""
    for _ in range(checks):
        try:
            code = call("GET", cid, tok, {"fields": "status_code"}).get("status_code")
        except ApiError:
            code = None
        if code == "PUBLISHED":
            try:
                recent = call("GET", f"{uid}/media", tok, {"fields": "id,timestamp", "limit": "3"}).get("data", [])
            except ApiError:
                recent = []
            for m in recent:
                ts = datetime.datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z").timestamp()
                if ts >= started - 120:
                    return m["id"]
            return recent[0]["id"] if recent else cid
        if code in ("ERROR", "EXPIRED"):
            return None
        time.sleep(10)
    return None


def publish_once(uid, tok, cid):
    """media_publish without double posts.
    5 Dec 2026 fix: Instagram sometimes posts the item AND answers with an error
    (e.g. "Application request limit reached", code 4 / 2207051). The old code only
    checked for network timeouts, so it retried and the same post went out 3 times.
    Now ANY error is followed by a check of the container; if it went live we keep it,
    and a container is never published a second time after a non-network error."""
    started = time.time()
    try:
        return call("POST", f"{uid}/media_publish", tok, {"creation_id": cid}, retry=False)["id"]
    except ApiError as e:
        err = e
        log(f"media_publish answered with an error for container {cid} ({e}); checking whether it went live")
    mid = _live_media_id(uid, tok, cid, started)
    if mid:
        log(f"Container {cid} did go live despite the error - not posting again")
        return mid
    if str(err).startswith("network:"):
        # never reached Instagram and not live: safe to publish the same container once more
        return call("POST", f"{uid}/media_publish", tok, {"creation_id": cid}, retry=False)["id"]
    raise err


def _norm(t):
    return re.sub(r"\s+", " ", (t or "")).strip()[:120]


def already_live(item, uid, tok):
    """Before any retry: is this post already on the account (an earlier try posted it but reported an error)?"""
    if item.get("type") == "story" or not item.get("caption"):
        return None
    try:
        recent = call("GET", f"{uid}/media", tok, {"fields": "id,timestamp,caption,permalink", "limit": "10"}).get("data", [])
    except ApiError:
        return None
    since = datetime.datetime.fromisoformat(item["publish_at"]).timestamp() - 900
    want = _norm(item["caption"])
    for m in recent:
        ts = datetime.datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z").timestamp()
        if ts >= since and _norm(m.get("caption")) == want:
            return m["id"], m.get("permalink", "")
    return None


def publish_item(item, uid, tok):
    t, urls, cap = item["type"], item["media_urls"], item.get("caption", "")
    alt = item.get("alt_text")
    temp = []

    def img(u):
        return ig_image_url(local_file(u), temp)

    try:
        if t == "feed":
            p = {"image_url": img(urls[0]), "caption": cap}
            if alt:
                p["alt_text"] = alt
            cid = create(uid, tok, p)
        elif t == "story":
            if is_video(urls[0]):
                cid = ig_video(uid, tok, local_file(urls[0]), {"media_type": "STORIES"})
            else:
                cid = create(uid, tok, {"image_url": img(urls[0]), "media_type": "STORIES"})
        elif t == "reel":
            rp = {"media_type": "REELS", "caption": cap, "share_to_feed": "true"}
            cov = None
            if item.get("cover_path"):
                try:
                    cov = local_file(item["cover_path"])
                except ApiError:
                    cov = None
            if cov:
                rp["cover_url"] = ig_image_url(cov, temp)  # designed cover (owner, 2 Dec 2026)
            else:
                rp["thumb_offset"] = "1600"  # fallback: a frame after the hook text has animated in
            cid = ig_video(uid, tok, local_file(urls[0]), rp)
        else:  # carousel
            kids = []
            for u in urls:
                if is_video(u):
                    k = ig_video(uid, tok, local_file(u), {"media_type": "VIDEO", "is_carousel_item": "true"})
                else:
                    k = create(uid, tok, {"image_url": img(u), "is_carousel_item": "true"})
                wait_ready(k, tok, 600)
                kids.append(k)
            cid = create(uid, tok, {"media_type": "CAROUSEL", "children": ",".join(kids), "caption": cap})
        wait_ready(cid, tok, 900 if t == "reel" or is_video(urls[0]) else 300)
        mid = publish_once(uid, tok, cid)
    finally:
        for fid, ptok in temp:  # tidy away the hidden helper photos
            try:
                call("DELETE", fid, ptok, base=FB_API)
            except Exception:  # noqa: BLE001
                pass
    link = ""
    try:
        link = call("GET", mid, tok, {"fields": "permalink"}).get("permalink", "")
    except ApiError:
        pass
    return mid, link


def run():
    if os.path.exists(os.path.join(HOME, "PAUSED")):
        return
    cfg = load_cfg()
    if not cfg.get("IG_ACCESS_TOKEN"):
        return
    pick_api(cfg)
    refresh(cfg)
    cfg = load_cfg()
    tok = cfg["IG_ACCESS_TOKEN"]
    now = datetime.datetime.now(IST)
    due = []
    for fn in sorted(os.listdir(QUEUE)) if os.path.isdir(QUEUE) else []:
        if not fn.endswith(".json"):
            continue
        path = os.path.join(QUEUE, fn)
        try:
            item = json.load(open(path))
        except ValueError:
            continue
        if item.get("status") != "queued":
            continue
        if datetime.datetime.fromisoformat(item["publish_at"]) <= now:
            due.append((item["publish_at"], path, item))
    if not due:
        run_facebook()
        run_linkedin()
        run_whatsapp_kit()
        return
    try:
        uid = cfg.get("IG_USER_ID") or me(tok)["user_id"]
    except ApiError as e:
        log(f"Cannot reach Instagram account: {e}")
        notify("BizWrap Instagram", "Cannot reach the Instagram account - check the access token.")
        return
    for _, path, item in sorted(due, key=lambda d: d[0]):
        late = (now - datetime.datetime.fromisoformat(item["publish_at"])).total_seconds() / 3600
        if late > 12:  # Mac was off/asleep for a long time - don't post stale content silently
            item["status"] = "skipped_late"
            json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)
            log(f"Skipped {item['id']}: {late:.0f} h late.")
            notify("BizWrap Instagram", f"Skipped {item['id']} - it was {late:.0f} hours late.")
            continue
        try:
            found = already_live(item, uid, tok)
            if found:
                mid, link = found
                item.update({"status": "published", "media_id": mid, "permalink": link,
                             "published_at": datetime.datetime.now(IST).isoformat(timespec="seconds")})
                log(f"{item['id']} is already live on Instagram ({link or mid}) - marked published, not posting again")
                json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)
                continue
            mid, link = publish_item(item, uid, tok)
            item.update({"status": "published", "media_id": mid, "permalink": link,
                         "published_at": datetime.datetime.now(IST).isoformat(timespec="seconds")})
            log(f"Published {item['id']} ({item['type']}) -> {link or mid}")
        except Exception as e:  # noqa: BLE001
            if "access blocked" in str(e).lower():
                # Meta account check pending - keep waiting without using up retries
                if item.get("last_error") != str(e):
                    log(f"Waiting: Meta has API access blocked; will retry {item['id']} every 10 min.")
                item["last_error"] = str(e)
                json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)
                continue
            item["tries"] = item.get("tries", 0) + 1
            item["last_error"] = str(e)
            if item["tries"] >= MAX_TRIES:
                item["status"] = "failed"
                notify("BizWrap Instagram", f"Could not publish {item['id']}: {e}")
            log(f"Error on {item['id']} (try {item['tries']}): {e}")
        json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)
    run_facebook()
    run_linkedin()
    run_whatsapp_kit()


# ---------------------------------------------------------------- whatsapp kit (free, manual 20-second share)
# WhatsApp has no free API for Status/Channels, so each day's post is handed to the owner's iPhone:
# media -> Photos album "BizWrap Daily" (iCloud Photos), WhatsApp-ready caption -> Notes (iCloud).
WA_ALBUM = "BizWrap Daily"
WA_SITE = "🌐 bizwrapindia.com"
WA_PHONE = "+919115617575"   # owner's iMessage number (28 Nov 2026): daily WhatsApp kit is sent here, free. NOT the business WhatsApp number.
WA_SELF = "919115513330"    # owner (1 Dec 2026): daily post also WhatsApped to the business number (self-chat via WhatsApp Desktop)
WA_PICS = os.path.expanduser("~/Pictures/BizWrap Daily")


def wa_caption(cap):
    import re
    keep = [ln for ln in cap.strip().splitlines() if not re.fullmatch(r"\s*(#\w+\s*)+", ln)]
    txt = "\n".join(keep).strip()
    txt = re.sub(r"\n{3,}", "\n\n", txt)
    txt = re.sub(r'DM\s+"GIFT"', 'Reply "GIFT"', txt)
    if "bizwrapindia.com" not in txt:
        txt += "\n\n" + WA_SITE
    return txt


def osa(script, *args):
    r = subprocess.run(["/usr/bin/osascript", "-e", script, *args], capture_output=True, text=True, timeout=300)
    if r.returncode != 0:
        raise ApiError(f"osascript: {r.stderr.strip()[:300]}")
    return r.stdout.strip()


def wa_kit(item):
    files = [local_file(u) for u in item["media_urls"]]
    if item["type"] == "carousel":
        files = files[:1]  # the cover slide is enough for a Status
    osa('''on run argv
        set f to {}
        repeat with p in argv
            set end of f to ((POSIX file (p as text)) as alias)
        end repeat
        tell application "Photos"
            if not (exists album "%s") then make new album named "%s"
            import f into album "%s" skip check duplicates true
        end tell
    end run''' % (WA_ALBUM, WA_ALBUM, WA_ALBUM), *files)
    day = datetime.datetime.fromisoformat(item["publish_at"]).strftime("%d %b %Y")
    kind = "Reel (video)" if item["type"] == "reel" else "Post"
    import html
    body = "<h1>WhatsApp " + html.escape(f"{day}: {kind}") + "</h1><div>Photos → album \"BizWrap Daily\" → newest item.</div><br>" + \
        "".join(f"<div>{html.escape(ln) or '<br>'}</div>" for ln in wa_caption(item.get("caption", "")).splitlines())
    # iMessage to the owner's phone: media + ready caption (free; Messages needs files outside hidden folders)
    os.makedirs(WA_PICS, exist_ok=True)
    sendable = []
    for f in files:
        dst = os.path.join(WA_PICS, os.path.basename(f)); shutil.copy(f, dst); sendable.append(dst)
    msg = (f"BizWrap WhatsApp {kind.lower()} for {day}. Forward the {'video' if item['type'] == 'reel' else 'photo'} "
           "and paste this caption on WhatsApp Status / Channel:\n\n" + wa_caption(item.get("caption", "")))
    osa('''on run argv
        tell application "Messages"
            set svc to 1st account whose service type = iMessage
            set b to participant (item 1 of argv) of svc
            repeat with i from 3 to count of argv
                send (POSIX file (item i of argv)) to b
            end repeat
            send (item 2 of argv) to b
        end tell
    end run''', WA_PHONE, msg, *sendable)
    osa('''on run argv
        tell application "Notes" to make new note with properties {name:(item 1 of argv), body:(item 2 of argv)}
    end run''', f"WhatsApp {day}: {kind}", body)
    # WhatsApp itself: WhatsApp Desktop on this Mac sends the post to the business number's own chat
    # ("Message yourself"). Free, no API. Needs Accessibility permission; failure only logs (iMessage already sent).
    if sendable and not os.path.exists(os.path.join(HOME, "NO_WHATSAPP_SEND")):
        try:
            import wa_send
            wa_send.send(WA_SELF, sendable[0], msg)
            log(f"WhatsApp: sent {item['id']} to +{WA_SELF} via WhatsApp Desktop")
        except Exception as e:  # noqa: BLE001
            log(f"WhatsApp Desktop send failed for {item['id']}: {e}")


def run_whatsapp_kit():
    if CLOUD or not os.path.isdir(QUEUE) or os.path.exists(os.path.join(HOME, "NO_WHATSAPP_KIT")):
        return
    now = datetime.datetime.now(IST)
    for fn in sorted(os.listdir(QUEUE)):
        if not fn.endswith(".json"):
            continue
        path = os.path.join(QUEUE, fn)
        try:
            item = json.load(open(path))
        except ValueError:
            continue
        if item.get("type") == "story" or item.get("wa_status") in ("ready", "failed", "skipped") \
                or item.get("status") in ("hold", "skipped_late", "failed"):
            continue
        when = datetime.datetime.fromisoformat(item["publish_at"])
        if when > now or item.get("status") != "published":
            continue  # send the kit only once the post is actually live on Instagram
        if (now - when).total_seconds() > 24 * 3600 or not item.get("media_urls"):
            item["wa_status"] = "skipped"
        else:
            try:
                wa_kit(item)
                item["wa_status"] = "ready"
                log(f"WhatsApp kit ready: {item['id']} (Photos album '{WA_ALBUM}' + Notes caption)")
                notify("BizWrap WhatsApp", "Today's WhatsApp post was sent to your phone (iMessage) and is in Photos > BizWrap Daily.")
            except Exception as e:  # noqa: BLE001
                item["wa_tries"] = item.get("wa_tries", 0) + 1
                item["wa_last_error"] = str(e)
                if item["wa_tries"] >= MAX_TRIES:
                    item["wa_status"] = "failed"
                log(f"WhatsApp kit error on {item['id']} (try {item['wa_tries']}): {e}")
        json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)


# ---------------------------------------------------------------- facebook page
def fb_publish(item, page, ptok):
    urls, cap = item["media_urls"], item.get("caption", "")
    t = item["type"]
    if t == "story":
        raise ApiError("Facebook Page stories are not permitted for this app (skipped)")
    if t == "reel" or is_video(urls[0]):
        r = multipart(f"https://graph-video.facebook.com/v24.0/{page}/videos",
                      {"access_token": ptok, "description": cap}, local_file(urls[0]))
        return r["id"], f"https://www.facebook.com/{r['id']}"
    if len(urls) == 1:
        r = fb_upload_photo(page, ptok, local_file(urls[0]), published=True, caption=cap)
        pid = r.get("post_id") or r["id"]
        return pid, f"https://www.facebook.com/{pid}"
    params = {"message": cap}
    for i, u in enumerate(urls):
        fid = fb_upload_photo(page, ptok, local_file(u), published=False)["id"]
        params[f"attached_media[{i}]"] = json.dumps({"media_fbid": fid})
    r = call("POST", f"{page}/feed", ptok, params, base=FB_API, retry=False)  # never auto-repeat a post
    return r["id"], f"https://www.facebook.com/{r['id']}"


def fb_already_live(item, page, ptok):
    """5 Dec 2026: before a Facebook retry, check whether an earlier try posted it anyway (timeout after posting)."""
    if item.get("type") == "story" or not item.get("caption"):
        return None
    try:
        posts = call("GET", f"{page}/published_posts", ptok, {"fields": "id,created_time,message", "limit": "10"},
                     base=FB_API).get("data", [])
    except ApiError:
        return None
    since = datetime.datetime.fromisoformat(item["publish_at"]).timestamp() - 900
    want = _norm(item["caption"])[:80]
    for m in posts:
        ts = datetime.datetime.strptime(m["created_time"], "%Y-%m-%dT%H:%M:%S%z").timestamp()
        if ts >= since and _norm(m.get("message"))[:80] == want:
            return m["id"], f"https://www.facebook.com/{m['id']}"
    return None


def run_facebook():
    cfg = load_cfg()
    page, ptok = cfg.get("FB_PAGE_ID"), cfg.get("FB_PAGE_TOKEN")
    if not page or not ptok or not os.path.isdir(QUEUE):
        return
    now = datetime.datetime.now(IST)
    for fn in sorted(os.listdir(QUEUE)):
        if not fn.endswith(".json"):
            continue
        path = os.path.join(QUEUE, fn)
        try:
            item = json.load(open(path))
        except ValueError:
            continue
        if item.get("status") in ("hold", "skipped_late") or item.get("fb_status") in ("published", "failed", "skipped"):
            continue
        when = datetime.datetime.fromisoformat(item["publish_at"])
        if when > now:
            continue
        if (now - when).total_seconds() > 12 * 3600:
            item["fb_status"] = "skipped"
            json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)
            continue
        try:
            found = fb_already_live(item, page, ptok)
            fid, link = found or fb_publish(item, page, ptok)
            item.update({"fb_status": "published", "fb_id": fid, "fb_link": link})
            log(f"Facebook: published {item['id']} ({item['type']}) -> {link or fid}")
        except Exception as e:  # noqa: BLE001
            item["fb_tries"] = item.get("fb_tries", 0) + 1
            item["fb_last_error"] = str(e)
            if item["type"] == "story" or item["fb_tries"] >= MAX_TRIES:
                item["fb_status"] = "skipped" if item["type"] == "story" else "failed"
                if item["fb_status"] == "failed":
                    notify("BizWrap Facebook", f"Could not post {item['id']} to Facebook: {e}")
            log(f"Facebook error on {item['id']} (try {item['fb_tries']}): {e}")
        json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)


# ---------------------------------------------------------------- linkedin (personal profile)
# LinkedIn keeps roughly the last 12 monthly API versions active; use last month's so it never goes stale.
LI_VERSION = (datetime.datetime.now() - datetime.timedelta(days=31)).strftime("%Y%m")
LI_RESERVED = set("\\|{}@[]()<>#*_~")


def li_text(caption):
    """Escape LinkedIn 'little text' reserved characters; keep #hashtags as real hashtags."""
    import re
    out = []
    for part in re.split(r"(#[A-Za-z0-9_]+)", caption):
        if re.fullmatch(r"#[A-Za-z0-9_]+", part or ""):
            out.append("{hashtag|\\#|" + part[1:] + "}")
        else:
            out.append("".join("\\" + c if c in LI_RESERVED else c for c in part))
    return "".join(out)


def li_req(method, url, tok, body=None, raw=None, ctype="application/json"):
    headers = {"Authorization": f"Bearer {tok}", "LinkedIn-Version": LI_VERSION,
               "X-Restli-Protocol-Version": "2.0.0"}
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = ctype
    elif raw is not None:
        data = raw
        headers = {"Authorization": f"Bearer {tok}", "Content-Type": "application/octet-stream"}
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            txt = r.read().decode() or "{}"
            return json.loads(txt), dict(r.headers)
    except urllib.error.HTTPError as e:
        raise ApiError(f"LinkedIn HTTP {e.code}: {e.read().decode(errors='replace')[:300]}")


def li_upload_image(url, owner, tok):
    init, _ = li_req("POST", "https://api.linkedin.com/rest/images?action=initializeUpload", tok,
                     {"initializeUploadRequest": {"owner": owner}})
    v = init["value"]
    img = open(local_file(url), "rb").read()
    li_req("PUT", v["uploadUrl"], tok, raw=img)
    return v["image"]


def li_upload_video(url, owner, tok, wait=900):
    """Upload an MP4 to LinkedIn (multi-part), finalise it and wait until it is AVAILABLE."""
    vid = open(local_file(url), "rb").read()
    init, _ = li_req("POST", "https://api.linkedin.com/rest/videos?action=initializeUpload", tok,
                     {"initializeUploadRequest": {"owner": owner, "fileSizeBytes": len(vid),
                                                  "uploadCaptions": False, "uploadThumbnail": False}})
    v = init["value"]
    etags = []
    for ins in v["uploadInstructions"]:
        _, hdr = li_req("PUT", ins["uploadUrl"], tok, raw=vid[ins["firstByte"]:ins["lastByte"] + 1])
        etag = next((val for k, val in hdr.items() if k.lower() == "etag"), None)
        if not etag:
            raise ApiError("LinkedIn video part upload returned no ETag")
        etags.append(etag.strip('"'))
    li_req("POST", "https://api.linkedin.com/rest/videos?action=finalizeUpload", tok,
           {"finalizeUploadRequest": {"video": v["video"], "uploadToken": v.get("uploadToken", ""),
                                      "uploadedPartIds": etags}})
    enc = urllib.parse.quote(v["video"], safe="")
    end = time.time() + wait
    while time.time() < end:
        info, _ = li_req("GET", f"https://api.linkedin.com/rest/videos/{enc}", tok)
        st = info.get("status")
        if st == "AVAILABLE":
            return v["video"]
        if st == "PROCESSING_FAILED":
            raise ApiError(f"LinkedIn video processing failed: {info.get('processingFailureReason', '?')}")
        time.sleep(10)
    raise ApiError("LinkedIn video still processing after wait")


def li_publish(item, owner, tok):
    vids = [u for u in item["media_urls"] if is_video(u)]
    urls = [u for u in item["media_urls"] if not is_video(u)]
    alt = item.get("alt_text", "")[:4000]
    content = None
    if item.get("type") == "reel" or (vids and not urls):
        if not vids:
            raise ApiError("no video for LinkedIn")
        title = (item.get("caption", "").strip().split("\n")[0] or "BizWrap India")[:200]
        ids = [li_upload_video(vids[0], owner, tok)]
        content = {"media": {"id": ids[0], "title": title}}
        urls = []
    if not urls and content is None:
        raise ApiError("no images for LinkedIn")
    if urls:
        ids = [li_upload_image(u, owner, tok) for u in urls[:20]]
    if urls and len(ids) == 1:
        content = {"media": {"id": ids[0], "altText": alt}}
    elif urls:
        content = {"multiImage": {"images": [{"id": i, "altText": alt} for i in ids]}}
    body = {"author": owner, "commentary": li_text(item.get("caption", ""))[:3000], "visibility": "PUBLIC",
            "distribution": {"feedDistribution": "MAIN_FEED", "targetEntities": [], "thirdPartyDistributionChannels": []},
            "content": content, "lifecycleState": "PUBLISHED", "isReshareDisabledByAuthor": False}
    _, hdr = li_req("POST", "https://api.linkedin.com/rest/posts", tok, body)
    pid = hdr.get("x-restli-id") or hdr.get("X-RestLi-Id", "")
    return pid, (f"https://www.linkedin.com/feed/update/{pid}/" if pid else "")


def run_linkedin():
    """Post to the owner's LinkedIn profile (li_*) and, once connected, the company Page (lip_*)."""
    cfg = load_cfg()
    run_linkedin_target(cfg.get("LI_ACCESS_TOKEN"), cfg.get("LI_MEMBER_URN"), cfg.get("LI_EXPIRES_AT"),
                        "li", "LinkedIn", "Ask Claude to reconnect LinkedIn.")
    run_linkedin_target(cfg.get("LIP_ACCESS_TOKEN"), cfg.get("LIP_ORG_URN"), cfg.get("LIP_EXPIRES_AT"),
                        "lip", "LinkedIn Page", "Ask Claude to reconnect the LinkedIn Page.")


def run_linkedin_target(tok, owner, exp, pre, label, fix):
    if not tok or not owner or not os.path.isdir(QUEUE):
        return
    now = datetime.datetime.now(IST)
    if exp:
        left = (datetime.datetime.fromisoformat(exp) - now).days
        if left <= 7 and now.hour == 10 and now.minute < 10:
            notify(f"BizWrap {label}", f"{label} connection expires in {left} days - {fix}")
        if left < 0:
            return
    for fn in sorted(os.listdir(QUEUE)):
        if not fn.endswith(".json"):
            continue
        path = os.path.join(QUEUE, fn)
        try:
            item = json.load(open(path))
        except ValueError:
            continue
        if item.get("type") in ("story",) or item.get("status") in ("hold", "skipped_late") \
                or item.get(f"{pre}_status") in ("published", "failed", "skipped"):
            continue
        when = datetime.datetime.fromisoformat(item["publish_at"])
        if when > now:
            continue
        if (now - when).total_seconds() > 12 * 3600 or not item.get("media_urls"):
            item[f"{pre}_status"] = "skipped"
            json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)
            continue
        try:
            pid, link = li_publish(item, owner, tok)
            item.update({f"{pre}_status": "published", f"{pre}_id": pid, f"{pre}_link": link})
            log(f"{label}: published {item['id']} -> {link or pid}")
        except Exception as e:  # noqa: BLE001
            item[f"{pre}_tries"] = item.get(f"{pre}_tries", 0) + 1
            item[f"{pre}_last_error"] = str(e)
            if item[f"{pre}_tries"] >= MAX_TRIES:
                item[f"{pre}_status"] = "failed"
                notify(f"BizWrap {label}", f"Could not post {item['id']} to {label}: {str(e)[:120]}")
            log(f"{label} error on {item['id']} (try {item[f'{pre}_tries']}): {e}")
        json.dump(item, open(path, "w"), indent=2, ensure_ascii=False)


def fb_setup():
    """Swap the owner's Facebook user key (FB_USER_TOKEN) for a non-expiring Page key, then delete it."""
    cfg = load_cfg()
    ut = cfg.get("FB_USER_TOKEN")
    if not ut:
        sys.exit("No FB_USER_TOKEN saved")
    pages = call("GET", "me/accounts", ut, {"fields": "id,name,access_token,tasks"}, base=FB_API).get("data", [])
    page = next((p for p in pages if "bizwrap" in p.get("name", "").lower()), None)
    if not page:
        sys.exit("No BizWrap page found for this key. Pages seen: " + ", ".join(p.get("name", "?") for p in pages))
    save_cfg_value("FB_PAGE_ID", page["id"])
    save_cfg_value("FB_PAGE_TOKEN", page["access_token"])
    lines = [l for l in open(CFG) if not l.startswith("FB_USER_TOKEN=")]
    open(CFG, "w").writelines(lines)
    os.chmod(CFG, 0o600)
    info = call("GET", "debug_token", page["access_token"], {"input_token": page["access_token"]}, base=FB_API).get("data", {})
    exp = info.get("expires_at", 0)
    print(f"Page connected: {page['name']} ({page['id']}); key expires: {'never' if not exp else datetime.datetime.fromtimestamp(exp)}; scopes: {info.get('scopes')}")


def status():
    for fn in sorted(os.listdir(QUEUE)):
        if fn.endswith(".json"):
            i = json.load(open(os.path.join(QUEUE, fn)))
            print(f"{i.get('publish_at', ''):27} {i.get('status', ''):13} {i.get('type', ''):9} {i['id']}  {i.get('permalink', '')}")


def check():
    cfg = load_cfg()
    pick_api(cfg)
    tok = token_or_die(cfg)
    m = me(tok)
    save_cfg_value("IG_USER_ID", m["user_id"])
    if not cfg.get("TOKEN_REFRESHED_AT"):
        save_cfg_value("TOKEN_REFRESHED_AT", datetime.datetime.now(IST).isoformat(timespec="seconds"))
    print(json.dumps(m, indent=2))
    try:
        lim = call("GET", f"{m['user_id']}/content_publishing_limit", tok, {"fields": "quota_usage,config"})
        print("publishing limit:", json.dumps(lim))
    except ApiError as e:
        print("publishing limit check failed:", e)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "check":
        check()
    elif cmd == "fb-setup":
        fb_setup()
    elif cmd == "stage" and len(sys.argv) == 3:
        stage(sys.argv[2])
    elif cmd == "run":
        import fcntl
        lockf = open(os.path.join(HOME, ".run.lock"), "w")
        try:
            fcntl.flock(lockf, fcntl.LOCK_EX | fcntl.LOCK_NB)  # never let two runs post at once
        except BlockingIOError:
            sys.exit(0)
        run()
        if ALERTS:
            sys.exit(1)
    elif cmd == "refresh":
        refresh(load_cfg(), force=True)
    elif cmd == "status":
        status()
    else:
        print(__doc__)
