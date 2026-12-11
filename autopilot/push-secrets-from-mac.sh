#!/bin/bash
# Run this ON THE MAC (owner). Copies the posting keys from ~/.bizwrap-instagram/config.env into this
# repo's GitHub secrets. Values go straight from the file to GitHub and are never printed.
# Re-run it after reconnecting LinkedIn or the LinkedIn Page (every ~60 days).
set -euo pipefail
REPO="aanchalb-gif/bizwrap-social"
CFG="$HOME/.bizwrap-instagram/config.env"
for K in IG_ACCESS_TOKEN IG_USER_ID API_BASE FB_PAGE_ID FB_PAGE_TOKEN LI_ACCESS_TOKEN LI_MEMBER_URN LI_EXPIRES_AT LIP_ACCESS_TOKEN LIP_ORG_URN LIP_EXPIRES_AT; do
  V=$(grep -E "^${K}=" "$CFG" | tail -1 | cut -d= -f2- | sed -e "s/^[\"']//" -e "s/[\"']$//" || true)
  if [ -n "$V" ]; then printf '%s' "$V" | gh secret set "$K" --repo "$REPO" >/dev/null && echo "saved $K"; else echo "not in config.env: $K (skipped)"; fi
done
