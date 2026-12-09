#!/bin/bash
exec >/tmp/studio-setup.log 2>&1
set -x
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq xvfb wget >/dev/null
if [ ! -x /opt/google/chrome/chrome ]; then
  wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  sudo apt-get install -y -qq /tmp/chrome.deb
fi
pkill -f 'Xvfb :99'; pkill -f '/opt/google/chrome/chrome'; pkill -f lv.js
sleep 1
nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 &
sleep 2
DISPLAY=:99 nohup /opt/google/chrome/chrome --no-sandbox --disable-dev-shm-usage --disable-gpu --no-first-run \
  --remote-debugging-port=9222 --remote-debugging-address=0.0.0.0 \
  --window-size=1280,900 --user-data-dir=/tmp/prof about:blank >/tmp/chrome.log 2>&1 &
sleep 5
cd /workspaces/studio
[ -d node_modules/ws ] || npm i ws >/dev/null 2>&1
nohup node /workspaces/studio/lv.js 127.0.0.1 3000 tok1 >/tmp/lv.log 2>&1 &
sleep 3
curl -s -o /dev/null -w "local3000=%{http_code}\n" http://127.0.0.1:3000/?t=tok1
git config user.email codespace@local
git config user.name codespace
cp /tmp/studio-setup.log /workspaces/studio/setup-log.txt
git add -A
git commit -m "setup log" || true
git push || true
