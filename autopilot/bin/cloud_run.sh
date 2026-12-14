#!/bin/bash
# Cloud posting round (GitHub Actions). GitHub's own timer starts runs 1-2 hours late, so the workflow
# starts several runs 3+ hours BEFORE each slot (repo is public = unlimited free minutes). A run posts
# everything due now, then waits for the next item due within WINDOW_MIN minutes and posts it on the exact
# minute, saving status to the repo after each round and pulling new queue items while it waits.
# Only one run is active at a time (concurrency group), so nothing is posted twice.
set -u
cd "$(dirname "$0")"
WINDOW_MIN=${WINDOW_MIN:-215}
MAX_RUN_MIN=${MAX_RUN_MIN:-330}
START=$(date +%s)
rc=0

save() {
  git add -A ../queue ../logs 2>/dev/null
  git diff --cached --quiet && return 0
  git commit -q -m "Publisher: update queue status"
  for i in 1 2 3 4 5; do git pull --rebase -q && git push -q && return 0; sleep 5; done
  echo "::warning::could not push queue status"
}

sync() {  # pick up items added since checkout (tree is clean after save)
  git pull --rebase -q || echo "::warning::git pull failed"
}

next_wait() {
python3 - <<PY
import json, os, glob, datetime
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
now = datetime.datetime.now(IST); best = None
for f in glob.glob(os.path.join(os.environ["BIZWRAP_HOME"], "queue", "*.json")):
    try: it = json.load(open(f))
    except ValueError: continue
    if it.get("status") != "queued": continue
    d = (datetime.datetime.fromisoformat(it["publish_at"]) - now).total_seconds()
    if 0 < d <= ${WINDOW_MIN}*60: best = d if best is None else min(best, d)
print(int(best) if best else 0)
PY
}

python3 ig_publish.py run || rc=$?
save
while :; do
  elapsed=$(( ($(date +%s) - START) / 60 ))
  [ "$elapsed" -lt "$MAX_RUN_MIN" ] || { echo "Run time limit reached"; break; }
  sync
  wait=$(next_wait)
  [ "$wait" -gt 0 ] || { echo "Nothing due in the next ${WINDOW_MIN} min - done"; break; }
  if [ "$wait" -gt 600 ]; then
    echo "Next item due in ${wait}s - checking again in 10 min"; sleep 600; continue
  fi
  echo "Next item due in ${wait}s - waiting"; sleep $(( wait + 3 ))
  python3 ig_publish.py run || rc=$?
  save
done
exit $rc
