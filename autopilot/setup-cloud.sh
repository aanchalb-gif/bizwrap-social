#!/bin/bash
# One-time setup at the start of each cloud content run: Chrome (for rendering), ffmpeg, Pillow.
set -u
SUDO=""; [ "$(id -u)" != "0" ] && command -v sudo >/dev/null && SUDO="sudo"
if ! command -v ffmpeg >/dev/null; then $SUDO apt-get update -qq && $SUDO apt-get install -y -qq ffmpeg >/dev/null; fi
python3 -c "import PIL" 2>/dev/null || pip install -q pillow || pip3 install -q pillow
find_chrome() { for p in "${CHROME_BIN:-}" /usr/bin/google-chrome /usr/bin/google-chrome-stable /usr/bin/chromium /usr/bin/chromium-browser $(ls -d "$HOME"/.cache/chrome/*/chrome-linux64/chrome 2>/dev/null); do
  [ -n "$p" ] && [ -x "$p" ] && "$p" --version >/dev/null 2>&1 && { echo "$p"; return 0; }; done; return 1; }
C=$(find_chrome) || {
  $SUDO apt-get install -y -qq libnss3 libatk-bridge2.0-0 libgbm1 libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libasound2t64 libasound2 libpango-1.0-0 libcairo2 libcups2 fonts-noto-color-emoji >/dev/null 2>&1
  (cd "$HOME" && npx -y @puppeteer/browsers install chrome@stable --path "$HOME/.cache/chrome" >/dev/null 2>&1)
  C=$(find_chrome) || { echo "SETUP FAILED: no working Chrome"; exit 1; }
}
echo "export CHROME_BIN=$C" > /tmp/bizwrap-env.sh
echo "Chrome: $C ($($C --version)) | $(ffmpeg -version | head -1)"
