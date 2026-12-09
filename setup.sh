#!/bin/bash
# studio: Chromium + Xvfb + MJPEG live view server
exec >/tmp/studio-setup.log 2>&1
set -x
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq xvfb libnss3 libatk-bridge2.0-0 libcups2 libgbm1 libasound2 fonts-liberation >/dev/null
if [ ! -x /tmp/cft/chrome-linux64/chrome ]; then
  npx -y @puppeteer/browsers install chrome@stable --path /tmp/cft
fi
CHROME=$(find /tmp/cft -name chrome -type f | head -1)
echo "CHROME=$CHROME"
pkill -f 'Xvfb :99' ; pkill -f chrome-linux64 ; pkill -f lv.js
sleep 1
nohup Xvfb :99 -screen 0 1280x900x24 >/tmp/xvfb.log 2>&1 &
sleep 2
DISPLAY=:99 nohup "$CHROME" --no-sandbox --disable-dev-shm-usage --disable-gpu --no-first-run \
  --remote-debugging-port=9222 --remote-debugging-address=0.0.0.0 \
  --window-size=1280,900 --user-data-dir=/tmp/prof about:blank >/tmp/chrome.log 2>&1 &
sleep 4
cd /workspaces/studio
[ -d node_modules/ws ] || npm i ws
nohup node /workspaces/studio/lv.js 127.0.0.1 3000 tok1 >/tmp/lv.log 2>&1 &
sleep 2
curl -s -o /dev/null -w "local3000=%{http_code}\n" http://127.0.0.1:3000/?t=tok1
