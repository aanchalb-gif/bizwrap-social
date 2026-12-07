# BizWrap India: social media autopilot (cloud)

Runs without the laptop.

- **Posting:** GitHub Actions (`.github/workflows/publish.yml`) publishes due items from `autopilot/queue/` to Instagram, the Facebook Page and LinkedIn. GitHub starts it about 8 minutes before each slot (07:00 Mon-Fri, 09:00 Sat/Sun, 13:00, 20:00 IST) and the job waits to post exactly on time; a backup start 17 minutes after each slot catches a skipped start. No outside timer needed.
- **Daily content:** a Claude cloud scheduled task runs every night at 00:05 IST, follows `studio/DAILY-TASK.md`, renders that day's posts and pushes them here. To start a new cloud chat with full context, paste `HANDOFF-PROMPT.md`.
- **Keys:** GitHub secrets only (never in files). After reconnecting LinkedIn on the Mac (every ~60 days) run `autopilot/push-secrets-from-mac.sh`.
- **Pause everything:** add an empty file `autopilot/PAUSED` (on github.com: Add file → Create new file).
- **Problems:** a failed post makes the GitHub run fail, and GitHub e-mails you.
