#!/bin/bash
# $1 == --fg : keep the live-view server in the foreground so the Codespaces port
# forwarding sees a process owned by the attached session.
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
pkill -f 'Xvfb :99'
pkill -f 'google/chrome'
pkill -f lv.js
sleep 1
sudo apt-get update -qq
sudo apt-get install -y -qq xvfb >/dev/null 2>&1
if [ ! -x /opt/google/chrome/chrome ]; then
  wget -q https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -O /tmp/c.deb
  sudo apt-get install -y -qq /tmp/c.deb >/dev/null 2>&1
fi
ls -l /opt/google/chrome/chrome || echo CHROME_MISSING
setsid nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 < /dev/null &
sleep 2
DISPLAY=:99 setsid nohup /opt/google/chrome/chrome --no-sandbox --disable-dev-shm-usage --disable-gpu --no-first-run --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1 --window-size=1280,900 --user-data-dir=/tmp/prof about:blank >/tmp/chrome.log 2>&1 < /dev/null &
sleep 8
curl -s http://127.0.0.1:9222/json/version | head -c 200
echo
[ -d node_modules/ws ] || timeout 120 npm i ws >/dev/null 2>&1
if [ "$1" = "--fg" ]; then
  echo "=== server foreground $(date -u)"
  pushlog
  exec node /workspaces/studio/lv.js 0.0.0.0 3000 tok1
fi
setsid nohup node /workspaces/studio/lv.js 0.0.0.0 3000 tok1 >/tmp/lv.log 2>&1 < /dev/null &
sleep 4
curl -s -o /dev/null -w "local3000=%{http_code}\n" "http://127.0.0.1:3000/?t=tok1"
echo "=== done $(date -u)"
pushlog
