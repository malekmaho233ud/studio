#!/bin/bash
LOG=/tmp/studio-setup.log
exec >$LOG 2>&1
set -x
export DEBIAN_FRONTEND=noninteractive
push(){
  cd /workspaces/studio || return
  cp $LOG setup-log.txt 2>/dev/null
  git config user.email codespace@local
  git config user.name codespace
  timeout 20 git add -A
  timeout 25 git commit -q -m "setup log"
  timeout 40 git push -q
}
echo "=== start $(date -u)"
sudo -n apt-get update -qq
echo "=== apt update rc=$?"
sudo -n apt-get install -y -qq xvfb wget ca-certificates
echo "=== apt install rc=$?"
push
if [ ! -x /opt/google/chrome/chrome ]; then
  timeout 180 wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  echo "=== wget rc=$? size=$(stat -c %s /tmp/chrome.deb 2>/dev/null)"
  sudo -n apt-get install -y -qq /tmp/chrome.deb
  echo "=== chrome deb rc=$?"
fi
pkill -f 'Xvfb :99'; pkill -f '/opt/google/chrome/chrome'; pkill -f lv.js
sleep 1
nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 &
sleep 2
DISPLAY=:99 nohup /opt/google/chrome/chrome --no-sandbox --disable-dev-shm-usage --disable-gpu --no-first-run \
  --remote-debugging-port=9222 --remote-debugging-address=0.0.0.0 \
  --window-size=1280,900 --user-data-dir=/tmp/prof about:blank >/tmp/chrome.log 2>&1 &
sleep 5
cd /workspaces/studio || exit 0
[ -d node_modules/ws ] || timeout 90 npm i ws
nohup node /workspaces/studio/lv.js 127.0.0.1 3000 tok1 >/tmp/lv.log 2>&1 &
sleep 3
curl -s -o /dev/null -w "local3000=%{http_code}\n" http://127.0.0.1:3000/?t=tok1
echo "=== done $(date -u)"
push
