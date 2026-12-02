#!/bin/bash
export PATH=/home/sandbox/node-v24.23.0-linux-x64/bin:$PATH
curl -s -m 2 localhost:8765/dev/nonexistent >/dev/null && exit 0
cd /downloads/proverb-court-reddit && setsid nohup node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/devserver.ts > /tmp/dev.log 2>&1 < /dev/null &
sleep 6
