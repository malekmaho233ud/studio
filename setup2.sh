#!/bin/bash
# Keeps the studio live view alive across lifecycle hooks by installing a cron job.
LOG=/tmp/studio-setup.log
exec >"$LOG" 2>&1
set -x
cd /workspaces/studio || exit 0
pushlog() {
  cp "$LOG" setup-log.txt 2>/dev/null
  git config user.email cs@local
  git config user.name cs
  git add -A >/dev/null 2>&1
  git commit -qm "setup log $(date +%s)" >/dev/null 2>&1
  if git push -q origin HEAD:main >/dev/null 2>&1; then echo PUSHED; else echo PUSH_FAILED; fi
}
echo "START $(date -u) args=$*"
pushlog
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq xvfb cron >/dev/null 2>&1
if [ ! -x /opt/google/chrome/chrome ]; then
  wget -q https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -O /tmp/c.deb
  sudo apt-get install -y -qq /tmp/c.deb >/dev/null 2>&1
fi
ls -l /opt/google/chrome/chrome || echo CHROME_MISSING
[ -d node_modules/ws ] || timeout 120 npm i ws >/dev/null 2>&1
LINE='* * * * * pgrep -f lv.js >/dev/null || (cd /workspaces/studio && setsid node lv.js 0.0.0.0 3000 tok1 >/tmp/lv.log 2>&1 &)'
REBOOT='@reboot (cd /workspaces/studio && sleep 20 && setsid nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 &) ; sleep 25 ; DISPLAY=:99 setsid node lv.js 0.0.0.0 3000 tok1 >/tmp/lv.log 2>&1'
( crontab -l 2>/dev/null | grep -v 'lv.js' ; echo "$LINE" ; echo "$REBOOT" ) | crontab -
crontab -l
sudo service cron start || sudo cron
sleep 2
setsid nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 < /dev/null &
sleep 3
DISPLAY=:99 setsid nohup /opt/google/chrome/chrome --no-sandbox --disable-dev-shm-usage --disable-gpu --no-first-run --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1 --window-size=1280,900 --user-data-dir=/tmp/prof about:blank >/tmp/chrome.log 2>&1 < /dev/null &
sleep 8
curl -s http://127.0.0.1:9222/json/version | head -c 120
echo
setsid nohup node /workspaces/studio/lv.js 0.0.0.0 3000 tok1 >/tmp/lv.log 2>&1 < /dev/null &
sleep 5
curl -s -o /dev/null -w "local3000=%{http_code}\n" "http://127.0.0.1:3000/?t=tok1"
echo "=== done $(date -u)"
pushlog
