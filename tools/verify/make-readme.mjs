// Builds docs/proofs/README.md from the saved command outputs. It pastes files, it never writes results by hand.
import { readFileSync, writeFileSync } from 'node:fs';
const o = (n) => readFileSync(`docs/proofs/output/${n}.txt`, 'utf8').trimEnd();
const tail = (n, k) => o(n).split('\n').slice(-k).join('\n');
const date = o('date');
const sec = (title, cmd, body) => `### ${title}\n\nCommand: \`${cmd}\`\n\n\`\`\`\n${body}\n\`\`\`\n`;
const N = 'node --import ./tools/register.mjs --experimental-strip-types --no-warnings';
const md = `# Verification proofs (read-only harness)

Generated ${date} (UTC) by \`tools/verify/run-all.sh\`, which runs each command below and saves its real output to \`docs/proofs/output/\`. This file only embeds those saved outputs. Re-run to refresh.

Scope limits (cannot be verified here): real Reddit/Devvit runtime, real devices and real mobile browsers (headless desktop Chrome with a 390x844 @2x emulation only), the real campaign graph (no campaign.json existed when this was written; the checker was tested on SYNTHETIC fixtures with an assumed schema), anything needing a second Reddit account.

## Results, failures first

${sec('FAIL candidates: leak check', `${N} tools/verify/leaks.ts`, o('leaks'))}
${sec('FAIL candidates: gate tsc --build (the real type gate; \`npm run test:types\`)', 'npx tsc --build', o('tsc-build'))}
${sec('Note: \`npx tsc --noEmit -p .\` (as named in the brief)', 'npx tsc --noEmit -p .', o('tsc-noEmit') + '\n(root tsconfig.json has "files": [] and only project references, so this command type-checks nothing; it passes vacuously.)')}
${sec('Solvability', `${N} tools/verify/solvability.ts`, o('solvability'))}
${sec('Season One campaign, in-repo validators and real campaign functions', `${N} tools/verify/campaign-repo.ts`, o('campaign-repo'))}
${sec('Season One campaign (JSON enumeration), every seal x choice combination)', `${N} tools/verify/campaign-real.ts`, o('campaign-real'))}
${sec('Book of Wisdom data and live source URL check (own HTTP GET)', 'node tools/verify/book-check.mjs', o('book'))}
${sec('Second path for the non-2xx URLs: fetched with the web-fetch tool (different egress). Saved as book-webfetch-recheck.txt', 'tools web_fetch --url <each of the 14>', o('book-webfetch-recheck'))}
${sec('Scoring golden (ranked 50/30/20)', `${N} tools/verify/scoring-golden.ts`, tail('golden', 30))}
${sec('Campaign checker (synthetic self-test, no real campaign yet)', `${N} tools/verify/campaign.ts`, o('campaign'))}
${sec('Unit tests (last lines)', 'npm run test:unit', tail('unit', 14))}
${sec('Vite build (last lines)', 'npx vite build', tail('vite-build', 8))}
${sec('Mobile audit, 390x844 @2x', `node tools/verify/mobile-shots.mjs docs/proofs/mobile  (dev server: ${N} tools/devserver.ts)`, o('mobile'))}

## Analysis notes (my reading of the outputs above; evidence listed)

- Result-screen overflow: \`.stamp\` uses \`@keyframes stampin\` from \`scale(2.2)\` (src/client/styles.css lines 162 and 227). Measured with CDP: during the animation the stamp's box spans x=-125 to 515 (641 px wide), the page scrollWidth is 515 and, in emulation, the layout viewport stayed at 515 afterwards. Hiding the stamp element returned scrollWidth to 390. After the animation settles, the stamp is 289 px wide and inside the screen. Whether a real phone keeps a widened viewport is not verified.
- Reason options: for 6 cases the correct reason option text starts with the same sentence as the case's missed-lead hint for a decisive evidence item, so the reason list restates undiscovered evidence. Separately, the correct reason is the uniquely longest reason option and is listed first in every case (see bias line). The client does not reorder options (grep of src/client/mystery.ts and src/server/routes/mystery.ts found no shuffle).
- Bottom nav: at scroll 0 the nav overlaps the lowest content on the people screen after a question is asked; after scrolling to the end nothing is covered (check at scroll end reports 0).

Screenshots are in \`docs/proofs/mobile/\` (audit.json holds the raw measurements).
`;
writeFileSync('docs/proofs/README.md', md);
console.log('wrote docs/proofs/README.md');
