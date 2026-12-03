# How BizWrap's Instagram runs itself (free)

```
6 PM daily   Claude task "BizWrap Instagram: create & schedule tomorrow's post"
             → designs tomorrow's post + story, checks every image, writes the caption
             → keeps the images and videos on this Mac (~/.bizwrap-instagram/media); at posting time they are uploaded straight to Instagram, Facebook and LinkedIn. No web hosting is used (Netlify was retired on 28 Nov 2026 because every upload cost 15 Netlify credits).
             → adds them to the queue (~/.bizwrap-instagram/queue)
Every 10 min Background publisher on this Mac (com.bizwrapindia.instagram-publisher)
             → posts anything due, using Instagram's free official API
             → renews the access key every ~20 days by itself
```

| You want to… | Do this |
|---|---|
| See what was posted / what's coming | Open `posts-log.md` in this folder, or run `/usr/bin/python3 ~/.bizwrap-instagram/bin/ig_publish.py status` |
| See the designs | `out/` folder. Captions are in the `YYYY-MM-DD-*-post.md` files. |
| **Stop all posting immediately** | `touch ~/.bizwrap-instagram/PAUSED` (delete that file to resume) |
| Cancel one post | Tell Claude, or change `"status"` to `"hold"` in its file in `~/.bizwrap-instagram/queue/` |
| Add your own video as a reel | Drop an .mp4 (vertical, 5–90 sec) in `footage/` with a name that says what it is |

**Needs:** the Mac switched on and awake at posting time (default posting times are 1 PM on weekdays and 11 AM at weekends). If the Mac is off for more than 12 hours past a post's time, that post is skipped rather than posted late, and you get a notification.

**Secrets:** the Instagram key is in `~/.bizwrap-instagram/config.env` (only readable by your user). Never paste it into chat or email.

**Free-service limits:** Instagram allows up to 100 API posts a day, and we use 2. Nothing uses Netlify any more. Instagram images go up as hidden Facebook Page photos (deleted after posting) and videos upload directly, so it all stays free.

## WhatsApp (added 28 Nov 2026)
WhatsApp can't be posted to automatically for free. So when each day's post goes live, the Mac sends the photo or reel plus a WhatsApp-ready caption by **iMessage to +91 91156 17575**, and also puts them in Photos (album "BizWrap Daily") and Notes. The owner forwards it to WhatsApp Status or the Channel in about 20 seconds. To stop it, create the file `~/.bizwrap-instagram/NO_WHATSAPP_KIT`.
