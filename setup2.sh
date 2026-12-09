#!/bin/bash
LOG=/tmp/studio-setup.log
exec >$LOG 2>&1
set -x
export DEBIAN_FRONTEND=noninteractive
cd /workspaces/studio || exit 0
pkill -f 'Xvfb :99'; pkill -f '/opt/google/chrome/chrome'; pkill -f lv.js
sleep 1
setsid nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 < /dev/null &
sleep 2
if [ -x /opt/google/chrome/chrome ]; then
  DISPLAY=:99 setsid nohup /opt/google/chrome/chrome --no-sandbox --disable-dev-shm-usage --disable-gpu --no-first-run \
    --remote-debugging-port=9222 --remote-debugging-address=0.0.0.0 \
    --window-size=1280,900 --user-data-dir=/tmp/prof about:blank >/tmp/chrome.log 2>&1 < /dev/null &
  echo "chrome=present"
else
  echo "chrome=MISSING"
fi
sleep 5
[ -d node_modules/ws ] || timeout 90 npm i ws
setsid nohup node /workspaces/studio/lv.js 127.0.0.1 3000 tok1 >/tmp/lv.log 2>&1 < /dev/null &
sleep 3
curl -s -o /dev/null -w "local3000=%{http_code}\n" http://127.0.0.1:3000/?t=tok1
echo "=== done $(date -u)"
cp $LOG setup-log.txt 2>/dev/null
git config user.email codespace@local; git config user.name codespace
timeout 20 git add -A; timeout 25 git commit -q -m "setup log"; timeout 40 git push -q
