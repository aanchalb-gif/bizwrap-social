#!/bin/bash
# Cloud posting round (GitHub Actions). Publishes everything due now, then waits for anything due in the
# next 20 minutes (the job starts ~8 min early) (e.g. the story 5 minutes after the post) and publishes that too, so one on-time trigger
# per slot (07:00 / 09:00 / 13:00 / 20:00 IST) covers post + story.
set -u
cd "$(dirname "$0")"
python3 ig_publish.py run; rc=$?
for i in 1 2 3 4; do
  wait=$(python3 - <<'PY'
import json, os, glob, datetime
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
now = datetime.datetime.now(IST); best = None
for f in glob.glob(os.path.join(os.environ["BIZWRAP_HOME"], "queue", "*.json")):
    try: it = json.load(open(f))
    except ValueError: continue
    if it.get("status") != "queued": continue
    d = (datetime.datetime.fromisoformat(it["publish_at"]) - now).total_seconds()
    if 0 < d <= 1200: best = d if best is None else min(best, d)
print(int(best) + 5 if best else 0)
PY
)
  [ "$wait" -gt 0 ] || break
  echo "Next item due in ${wait}s - waiting"; sleep "$wait"
  python3 ig_publish.py run || rc=$?
done
exit $rc
