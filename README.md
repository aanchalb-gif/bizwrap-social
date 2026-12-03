# BizWrap India: social media autopilot (cloud)

Runs without the laptop.

- **Posting:** GitHub Actions (`.github/workflows/publish.yml`) publishes due items from `autopilot/queue/` to Instagram, the Facebook Page and LinkedIn. cron-job.org triggers it at exactly 07:00, 09:00, 13:00 and 20:00 IST; GitHub's own timer re-checks 10 minutes later as a backup.
- **Daily content:** a Claude cloud scheduled task runs every evening at 18:00 IST, follows `studio/DAILY-TASK.md`, renders tomorrow's posts and pushes them here.
- **Keys:** GitHub secrets only (never in files). After reconnecting LinkedIn on the Mac (every ~60 days) run `autopilot/push-secrets-from-mac.sh`.
- **Pause everything:** add an empty file `autopilot/PAUSED` (on github.com: Add file → Create new file).
- **Problems:** a failed post makes the GitHub run fail, and GitHub e-mails you.
