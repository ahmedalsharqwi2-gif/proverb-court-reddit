#!/bin/bash
# usage: ws.sh USER UPTO cmd...   (server lives only for this call)
export PATH=/home/sandbox/node-v24.23.0-linux-x64/bin:$PATH
U=$1; N=$2; shift 2
cd /downloads/proverb-court-reddit
node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/devserver.ts > /tmp/dev.log 2>&1 &
SP=$!
for i in 1 2 3 4 5 6 7 8 9 10; do sleep 1; curl -s -m 1 "localhost:8765/dev/unlock?as=$U&upto=$N" | grep -q ok && break; done
cd /downloads/trailer-v3; "$@"
kill $SP 2>/dev/null; wait $SP 2>/dev/null
