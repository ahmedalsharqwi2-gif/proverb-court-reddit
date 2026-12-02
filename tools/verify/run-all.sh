#!/usr/bin/env bash
# Runs every verification command and stores real output under docs/proofs/output/. Then builds docs/proofs/README.md.
# Run from the repo root after `npm ci`. Exit code is not used: failures are recorded, never hidden.
cd "$(dirname "$0")/../.."
mkdir -p docs/proofs/output
N="node --import ./tools/register.mjs --experimental-strip-types --no-warnings"
run() { name=$1; shift; { echo "\$ $*"; "$@" 2>&1; echo "[exit code: $?]"; } > docs/proofs/output/$name.txt; }
run solvability $N tools/verify/solvability.ts
run leaks $N tools/verify/leaks.ts
run campaign-repo $N tools/verify/campaign-repo.ts
run campaign-real $N tools/verify/campaign-real.ts tools/verify/data/campaign-old-city
run book node tools/verify/book-check.mjs src/server/mystery/book/content.json src/server/mystery/campaign/campaign.json
cp /tmp/webfetch-recheck.txt docs/proofs/output/book-webfetch-recheck.txt 2>/dev/null
run golden $N tools/verify/scoring-golden.ts
run hoot-consistency $N tools/verify/hoot-consistency.ts src/server/mystery/hoot/content.json
run campaign $N tools/verify/campaign.ts
run unit npm run test:unit
run tsc-noEmit npx tsc --noEmit -p .
run tsc-build npx tsc --build
run vite-build npx vite build
{ echo '$ grep hidden puzzle keys in dist/client (brief point 3: JS must not carry them)'; for pat in '"mass"' 'canOpenRoom6At7thBell' 'deflectLine' 'holdLine' 'answerOrder'; do if grep -rq "$pat" dist/client/ 2>/dev/null; then echo "FAIL $pat present in client bundle"; else echo "clean: $pat absent from client bundle"; fi; done; } > docs/proofs/output/bundle-leaks.txt
$N tools/devserver.ts > /tmp/verify-dev.log 2>&1 & DEV=$!
sleep 2
run mobile node tools/verify/mobile-shots.mjs docs/proofs/mobile
kill $DEV 2>/dev/null
date -u +"%Y-%m-%dT%H:%M:%SZ" > docs/proofs/output/date.txt
node tools/verify/make-readme.mjs
