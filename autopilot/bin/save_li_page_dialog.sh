#!/bin/zsh
# Asks for the Primary Client Secret of the LinkedIn app BizWrap PAGE Publisher in a Mac pop-up and saves it. Never prints it.
CFG="$HOME/.bizwrap-instagram/config.env"
T=$(/usr/bin/osascript -e 'tell application "System Events" to activate' -e 'tell application "System Events" to text returned of (display dialog "Paste the Primary Client Secret of the LinkedIn app BizWrap PAGE Publisher (it starts with WPL_AP1.), then click Save." default answer "" with hidden answer buttons {"Cancel", "Save"} default button "Save" with title "BizWrap LinkedIn Page" with icon note)' 2>/dev/null) || { echo "cancelled"; exit 1; }
S=$(print -r -- "$T" | /usr/bin/grep -oE 'WPL_AP[0-9]\.[A-Za-z0-9_.=+/-]+' | head -1)
unset T
if [[ -z "$S" ]]; then echo "no WPL_AP secret found in what was pasted - not saved"; exit 1; fi
touch "$CFG"; chmod 600 "$CFG"
grep -v '^LIP_CLIENT_SECRET=' "$CFG" > "$CFG.tmp"; mv "$CFG.tmp" "$CFG"; chmod 600 "$CFG"
print -r -- "LIP_CLIENT_SECRET=$S" >> "$CFG"
echo "saved (${#S} chars, WPL format)"
unset S
