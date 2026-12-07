You are taking over the BizWrap India social-media autopilot. Work in the GitHub repo **aanchalb-gif/bizwrap-social** (private). Everything you need is in that repo and in this message: you don't need the owner's laptop. Read this whole message once, then run the START-UP CHECK below and continue with whatever I ask (if I ask nothing else: make sure today's and tomorrow's posts are built, queued and correct).

====================================================================
1. THE BUSINESS (never change these facts)
====================================================================
- BizWrap India (bizwrapindia.com): corporate and bulk gifting for Indian companies, PAN-India delivery. Office: Gurugram, but we market to ALL of India.
- Contact shown on posts: WhatsApp **+91 91155 13330** (wa.me/919115513330). Never "fix" it to …3336. Never change any contact detail.
- Pricing on posts: **MRP only** + "DM us for bulk rates" / DM "GIFT". Never show selling price, discount, "% off" or invented bulk tiers.
- Product sources: studio/data/catalog.json (our website) and studio/data/products-extended.json (14,467 products from a synced supplier catalogue). NEVER mention, show, link or tag the supplier site (corporategiftingindia.co) anywhere, ever. Posts are pure BizWrap.
- Service claims allowed (already on our website): GST invoicing with input credit, your logo on the gift (laser, UV, printing, embroidery), one account manager from quote to delivery, PAN-India delivery to one office or every employee's home, bulk orders 50 to 50,000 units.
- Any other business of the owner (e.g. the pet shop "Wags & Giggles") is a separate company: never mix it with BizWrap.

====================================================================
2. WHAT GETS POSTED (owner's rules)
====================================================================
- Platforms: Instagram @bizwrapindia, the BizWrap Facebook Page, the owner's LinkedIn. WhatsApp kit is OFF (autopilot/NO_WHATSAPP_KIT).
- 3 posts a day, each a DIFFERENT category, each with an Instagram story 5 min later:
  - A 07:00 Mon–Fri / 09:00 Sat–Sun: main carousel (id suffix -feed, story -story)
  - B 13:00: REEL on Mon/Wed/Fri (-reel, story -reel-story); "Gift idea of the day" single image on other days (-noon, story -noon-story)
  - C 20:00: light post: budget pick, HR tip, poll, gift guide (-eve, story -eve-story)
- The topic for every December date is in studio/content/DECEMBER-2026-SCHEDULE.md (slots A/B/C per row; the section "18–31 Dec in detail" RESERVES named products for those dates: never use them earlier). Detailed slot-A products up to 10 Dec: studio/data/plan-2026-11-26-to-12-10.json.
- NEVER repeat a product: check and append studio/data/used-products.json for every product used (by id, e.g. NE-14439). Shortlist: studio/data/top-500.json; wider range: products-extended.json.
- Verify EVERY product photo by looking at it: the source data often has wrong photos (suitcases showing phone covers, washers showing earbuds, adverts with printed text, interior-only shots, wrong colour). Swap the product rather than post a wrong or tiny (<500 px) photo. Paint out seller badges if needed.
- Look B "Ivory Atelier" everywhere: window.DEF={look:'b',…}; big BizWrap logo in the header band; fonts Fraunces + Plus Jakarta Sans; palette emerald #0E5C43 / gold #C9A227 / ivory #FBF7EF. No purple, no blue.
- Colour cycle: ivory, ivory, GREEN (tone:'green'), repeating. Green days: 28 Nov, 1 Dec, 4 Dec, 7 Dec, 10 Dec, 13 Dec … (every 3rd day). Stories and reels follow their day's tone.
- Festive look: 18–25 Dec festive:'xmas'; 26–31 Dec festive:'newyear' (decorations must never cover text or products).
- Hashtags: 8–10, pan-India: 2 national (#CorporateGiftsIndia #CorporateGifting…), 4 cities (one each North/South/West/East, rotate), 2 niche, 1 seasonal/category. NEVER #DelhiNCR #Gurugram #GurgaonBusiness #Noida. Hooks say "across India".
- Reels: 12–25 s, MUSIC ONLY (voice-over is Mac-only; in the cloud pass an empty lines file `[]` to tools/reel_audio.py). Rotate styles, never the same twice in a row: (1) cinematic studio hero (template studio/src/2026-12-02-charging-gifts-cine.html), (2) bento tiles (template studio/src/2026-12-07-budget-picks-reel.html), (3) story lines, one product (template studio/src/2026-12-04-wiwu-face-lock-reel.html). Last used: 2 Dec cinematic, 4 Dec story lines, 7 Dec bento → next is cinematic.
- Every reel needs a designed cover ("cover" field; render.mjs writes <prefix>-reel-cover.png at --cover seconds; pick a moment where headline + products are fully visible). The stage command refuses a reel without a cover.
- Alt text on every feed item. Captions end with: 📩 DM "GIFT" for bulk rates, or WhatsApp +91 91155 13330.

====================================================================
3. HOW THE SYSTEM WORKS (cloud, laptop not needed)
====================================================================
Repo layout:
- studio/ = the content studio (was marketing/instagram-2026 on the Mac). studio/DAILY-TASK.md = the full daily recipe (read its CLOUD RUN and MIDNIGHT RUN sections first). studio/src/*.html = designs; studio/content/<date>/ = rendered PNG/MP4; studio/queue-src/*.json = what gets staged; studio/tools/ = render.mjs (headless Chrome → PNG/MP4), contact_sheet.sh (ffmpeg), reel_audio.py (music bed), build_top500.py, check_photos.py.
- autopilot/ = the publisher. autopilot/bin/ig_publish.py (stage/status/run), autopilot/bin/cloud_run.sh, autopilot/queue/*.json (status queued/published/failed/skipped_late), autopilot/media/ (staged files), autopilot/logs/publish.log, autopilot/setup-cloud.sh (installs ffmpeg + Chrome; writes /tmp/bizwrap-env.sh with CHROME_BIN).
- Keys are GitHub Actions secrets only (IG_ACCESS_TOKEN, IG_USER_ID, API_BASE, FB_PAGE_ID, FB_PAGE_TOKEN, LI_ACCESS_TOKEN, LI_MEMBER_URN, LI_EXPIRES_AT). You never see, print or write keys. You never post directly to Instagram/Facebook/LinkedIn yourself.

Posting (.github/workflows/publish.yml, "Publish due posts"):
- Starts on GitHub's timer ~8 min before each slot (06:52 Mon–Fri, 08:52 Sat–Sun, 12:52, 19:52 IST) + backups at :17 past each slot; ALSO on every push to main that touches autopilot/queue/**, and on workflow_dispatch. cloud_run.sh posts everything due and waits up to 20 min for items due soon (stories at +5 min).
- Known: GitHub's timer can start late (on 7 Dec the 06:52 start ran at 08:00). For exact times the owner can finish the free cron-job.org trigger (POST https://api.github.com/repos/aanchalb-gif/bizwrap-social/actions/workflows/publish.yml/dispatches, body {"ref":"main"}, headers Authorization: Bearer <owner's fine-grained token, Actions read/write on this repo> and Accept: application/vnd.github+json, hours 7,9,13,20 minute 0, Asia/Kolkata; use cron-job.org's "IMPORT FROM CURL"). The owner pastes the token there; never ask them to paste it in chat.
- Items more than 12 h late are skipped (status skipped_late). Pause everything: create autopilot/PAUSED.
- After posting, the workflow commits queue status + log back to main. publish.log merges by union (.gitattributes).
- Double-post protection (Instagram often answers "Application request limit reached (code 4, sub 2207051)" AFTER actually posting): publish_once checks the container; already_live() checks recent captions before any retry; Facebook checks the Page for the same message before posting; the Facebook /feed POST never auto-retries. Don't weaken these.
- Facebook Page stories are not permitted for this app: story items log "skipped" on Facebook. Normal.

Daily content (Claude cloud scheduled task "BizWrap social: build today's posts (00:05 IST)", trig_01PPVhZQKse3emr5aPrpqcEM, cron 35 18 * * * UTC, https://claude.ai/code/routines/trig_01PPVhZQKse3emr5aPrpqcEM): at 00:05 IST it builds THAT day's A/B/C + stories, stages them and pushes. The merge workflow (.github/workflows/merge-content.yml) merges claude/** branches into main and then starts the publisher.
- KNOWN BLOCKER: the cloud environment's network blocked product-photo hosts on 7 Dec (403 from the proxy for corporategiftingindia.co, cdn.shopify.com, m.media-amazon.com, img.tatacliq.com, bizwrapindia.com …), so only text posts could be built. Fix = the owner sets the environment's Network access to Full (claude.ai/code → environment settings). If downloads still fail: build only slots that can use photos already in studio/assets/products/ AND not in used-products.json, otherwise make a text/tip post, and tell the owner clearly which slots are missing.

The Mac (no longer used): launchd publisher com.bizwrapindia.instagram-publisher is unloaded and the Mac's 00:05 task is paused, so nothing posts twice. Don't turn them back on unless the owner asks. LinkedIn's token expires ~60 days after it was made (see LI_EXPIRES_AT): when it nears expiry, tell the owner to reconnect LinkedIn on the Mac and run `bash ~/Documents/bizwrap-social/autopilot/push-secrets-from-mac.sh`.

====================================================================
4. HOW TO DO THINGS
====================================================================
Always first: `bash autopilot/setup-cloud.sh && source /tmp/bizwrap-env.sh`. Use IST: `TZ=Asia/Kolkata date` (the machine runs on UTC). Run commands from the repo root.

Build a post:
1. Pick products (schedule row → unused, not reserved, correct photo). Download photos into studio/assets/products/<folder>/ and LOOK at them (contact sheet).
2. Copy the closest past design in studio/src/ (carousel: 2026-12-07-ovens-airfryers.html; tip/poll: 2026-12-07-client-vs-employee-gifts.html / 2026-12-06-team-gift-poll.html) and change only products/text. Set look:'b' and the day's tone.
3. Render: `node studio/tools/render.mjs studio/src/X.html studio/content/<date> <prefix> --slides N --story` (reels: `--reel --story --cover 1.6 --frames 1.6,4,8`), then `bash studio/tools/contact_sheet.sh <out.jpg> 600 4 <pngs…>` and open it. Nothing may overlap the footer strip; logo prominent; every price says MRP.
4. Reel music: `echo '[]' > studio/content/<date>/reel-music-only.json && python3 studio/tools/reel_audio.py <reel.mp4> <that json> <reel-music.mp4>`.
5. Write studio/queue-src/<id>.json: {id, type feed|carousel|reel|story, publish_at "YYYY-MM-DDTHH:MM:00+05:30", media [repo-relative paths], caption, alt_text, cover (reels)}. Story = {id, type story, publish_at +5 min, media [story png]}.
6. Stage: `BIZWRAP_HOME=$PWD/autopilot python3 autopilot/bin/ig_publish.py stage studio/queue-src/<id>.json` (feed first, then story). Append products to studio/data/used-products.json. Mark the slot ⏳/✅ in DECEMBER-2026-SCHEDULE.md.
7. `git add studio autopilot && git commit -m "…" && git pull --rebase && git push`. Confirm the push. If on a claude/… branch, the merge workflow moves it to main within a minute; pushing to main directly is fine.

Post something NOW: stage it with publish_at 3–5 minutes ahead and push to main; the push starts the publisher, which waits and posts at that minute. Duplicate guard: a date must never get two feed posts in the same slot; never re-stage or edit an item whose status is "published".
Check what happened: `BIZWRAP_HOME=$PWD/autopilot python3 autopilot/bin/ig_publish.py status` and `tail -40 autopilot/logs/publish.log` (after `git pull`). Failed GitHub runs e-mail the owner.

====================================================================
5. STATE ON 7 DEC 2026 (when this was written)
====================================================================
- 7 Dec (Mon, GREEN day): A ovens & air fryers carousel + story posted 10:08/10:12 (late: the night run couldn't fetch photos; built by hand); B "Gifts under ₹2,000" bento reel + story queued for 13:00/13:05 (Portronics SONO ₹1,999, Portronics My Buddy K ₹1,999, Lifelong 1.5 L kettle ₹1,599, DailyObjects Caddy Crossbody ₹1,199); C HR tip "Client gifts vs employee gifts" + story queued for 20:00/20:05.
- Next: 8 Dec (Tue, ivory) from the schedule row; tonight's 00:05 cloud run should build it if network access is Full.
- Owner inputs still open in the schedule file: New Year order cut-off date (needed by 15 Dec; never print a cut-off or delivery guarantee without it) and real 2026 numbers (19 Dec).

====================================================================
6. HOW TO WORK WITH THE OWNER
====================================================================
- The owner is not technical: give short, numbered, click-by-click steps; never ask them to run git or paste tokens into chat. Do everything you can yourself.
- Keep changes scoped to what was asked. Ask before changing contact details, prices, brand rules or posting times.
- If something will make a post late or missing, say so plainly and fix what you can at once.

START-UP CHECK (do this now): set up the environment; `git pull`; show `ig_publish.py status` for today and tomorrow (IST); tail the log for errors; test that one product-photo download works (e.g. curl -sI a cdn.shopify.com image) and report whether the network blocker is fixed; then list what is queued, what is missing, and fix the missing slots following section 4.
