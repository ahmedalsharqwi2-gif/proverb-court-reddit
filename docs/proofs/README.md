# Verification proofs (read-only harness)

Generated 2026-12-01T23:43:23Z (UTC) by `tools/verify/run-all.sh`, which runs each command below and saves its real output to `docs/proofs/output/`. This file only embeds those saved outputs. Re-run to refresh.

Scope limits (cannot be verified here): real Reddit/Devvit runtime, real devices and real mobile browsers (headless desktop Chrome with a 390x844 @2x emulation only), the real campaign graph (no campaign.json existed when this was written; the checker was tested on SYNTHETIC fixtures with an assumed schema), anything needing a second Reddit account.

## Results, failures first

### FAIL candidates: leak check

Command: `node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/leaks.ts`

```
$ node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/leaks.ts
LEAKS  cases=113 checks=5909
FAILURES (6):
  FAIL mystery-079: text of missed e:basket appears
  FAIL mystery-020: text of missed e:tally appears
  FAIL mystery-081: text of missed e:loaves appears
  FAIL mystery-083: text of missed e:dice appears
  FAIL mystery-042: text of missed e:debtchit appears
  FAIL mystery-099: text of missed e:clinic appears
cases with clean public projection: 107/113
bias (informational): correct reason is uniquely longest in 113/113, correct verdict uniquely longest in 63/113; correct reason listed first in 113/113, verdict first in 104/113
NOTE: the solution verdict/reason ids appear in the public verdict/reason lists by design (all options are listed); that is not counted as a leak unless an option is marked or has extra fields.
[exit code: 1]
```

### FAIL candidates: gate tsc --build (the real type gate; `npm run test:types`)

Command: `npx tsc --build`

```
$ npx tsc --build
src/shared/world.ts(5,42): error TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.
[exit code: 2]
```

### Note: `npx tsc --noEmit -p .` (as named in the brief)

Command: `npx tsc --noEmit -p .`

```
$ npx tsc --noEmit -p .
[exit code: 0]
(root tsconfig.json has "files": [] and only project references, so this command type-checks nothing; it passes vacuously.)
```

### Solvability

Command: `node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/solvability.ts`

```
$ node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/solvability.ts
SOLVABILITY  cases=113 (registry + campaign/ cases found)
FAILURES (0):
validateCase clean:        113/113
decisive path >= 85:      113/113  (min 100, avg 100.0)
no-evidence guess low:     113/113
wrong verdict scores less: 113/113
[exit code: 0]
```

### Campaign checker (synthetic self-test, no real campaign yet)

Command: `node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/campaign.ts`

```
$ node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/campaign.ts
campaign.json NOT FOUND at src/server/mystery/campaign/campaign.json. Running SYNTHETIC self-test of the checker (fixtures are fake, schema is assumed).
SYNTHETIC tools/verify/fixtures/synthetic-bad-dead-end.json: FAIL {"cases":7,"statesExplored":11,"endingsReached":"1/2"}
    - case end_f is not reachable from start
    - dead end: c2f has no available next case or ending
    - ending firm_ending is unreachable
    - route firm never reaches an ending
SYNTHETIC tools/verify/fixtures/synthetic-bad-ending-unreachable.json: FAIL {"cases":7,"statesExplored":15,"endingsReached":"2/3"}
    - ending secret_ending is unreachable
SYNTHETIC tools/verify/fixtures/synthetic-bad-flag-never-set.json: FAIL {"cases":7,"statesExplored":13,"endingsReached":"1/2"}
    - c3: requires flag "never_set_flag" that nothing sets
    - case end_m is not reachable from start
    - dead end: c3 has no available next case or ending
    - ending mercy_ending is unreachable
    - route mercy never reaches an ending
SYNTHETIC tools/verify/fixtures/synthetic-bad-route-no-ending.json: FAIL {"cases":7,"statesExplored":13,"endingsReached":"1/2"}
    - case end_f is not reachable from start
    - dead end: c3 has no available next case or ending
    - ending firm_ending is unreachable
    - route firm never reaches an ending
SYNTHETIC tools/verify/fixtures/synthetic-bad-side-mandatory.json: FAIL {"cases":7,"statesExplored":9,"endingsReached":"2/2"}
    - side mystery not optional at c1 (flags: route_mercy): only side cases are on offer
    - side mystery not optional at c1 (flags: route_firm): only side cases are on offer
    - no path from start to an ending that skips every side case
SYNTHETIC tools/verify/fixtures/synthetic-bad-unreachable-case.json: FAIL {"cases":8,"statesExplored":15,"endingsReached":"2/2"}
    - case orphan is not reachable from start
SYNTHETIC tools/verify/fixtures/synthetic-good.json: PASS {"cases":7,"statesExplored":15,"endingsReached":"2/2"}
SELF-TEST OK: good fixture passes, every broken fixture is caught
[exit code: 0]
```

### Unit tests (last lines)

Command: `npm run test:unit`

```
  ---
  duration_ms: 0.594182
  type: 'test'
  ...
1..59
# tests 59
# suites 0
# pass 59
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1081.599271
[exit code: 0]
```

### Vite build (last lines)

Command: `npx vite build`

```

art/scene/courtroom.webp referenced in art/scene/courtroom.webp didn't resolve at build time, it will remain unchanged to be resolved at runtime

art/scene/bg-desk.webp referenced in art/scene/bg-desk.webp didn't resolve at build time, it will remain unchanged to be resolved at runtime

art/scene/bg-court.webp referenced in art/scene/bg-court.webp didn't resolve at build time, it will remain unchanged to be resolved at runtime
✔ Build complete (1038ms)
[exit code: 0]
```

### Mobile audit, 390x844 @2x

Command: `node tools/verify/mobile-shots.mjs docs/proofs/mobile  (dev server: node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/devserver.ts)`

```
$ node tools/verify/mobile-shots.mjs docs/proofs/mobile
captured 01-home-first-load.png  buttons: ["Show me around","Skip"]
captured 02-home.png  buttons: ["Mute sound","Quick Verdict","Mill Village","Harbor","Caravan Road","Today's case","Weavers' Quarter","Festival Fairground","Enter the case","Start your adventure","Start a survival run","Open the duel hall","Courtroom ambience (quiet loop)Off"]
captured 03-personal-hub.png  buttons: ["Mute sound","Back","Enter your case","Map of regions1 open","Investigatorthe notebook shows how many ","Judgethe verdict screen shows a checklis","Explorermap districts open one solved ca","Strategistshows questions left for each "]
captured 04-case-intro.png  buttons: ["Mute sound","Back","Open the case file"]
captured 05-people.png  buttons: ["Mute sound","Back","KwameThe merchant","KenjiHis assistant","ElenaCloth seller next door","Auntie MeiBread seller","People","Evidence","Notebook 0","Build my verdict"]
captured 05b-people-questioned.png  buttons: ["Mute sound","Back","All people","Who knew the chest was full?Costs 1 ques","Any quarrels lately?Costs 1 question","Present evidence","People","Evidence","Notebook 1","Build my verdict"]
captured 06-evidence.png  buttons: ["Mute sound","Back","Show as a list","The shop door lock. Iron lock with a bra","Kwame's ledger. A worn account book.","Sketch map of the lane. A hand-drawn map","A paper from the sweepings. A creased sl","Wedding invitation. A card on Elena's co","The back room shelf. A shelf where the c","Hint (6 left)","People","Evidence","Notebook 1","Build my verdict"]
captured 06b-evidence-detail.png  buttons: ["Mute sound","Back","Show as a list","The shop door lock. Iron lock with a bra","Kwame's ledger. A worn account book.","Sketch map of the lane. A hand-drawn map","A paper from the sweepings. A creased sl","Wedding invitation. A card on Elena's co","The back room shelf. A shelf where the c","Hint (6 left)","People","Evidence","Notebook 1","Build my verdict"]
captured 07-verdict-1.png  buttons: ["Mute sound","Back","Kenji, the assistant, took the chest","Elena, the neighbor, took the chest","Kwame staged the theft himself","A stranger broke in and took it","Next","Back to the case"]
captured 07b-verdict-2.png  buttons: ["Mute sound","Back","His own account is contradicted: a key c","He had a motive: his wages were docked t","They quarreled with the merchant and wer","The door was not forced, so the owner mu","Next","Previous step"]
captured 07c-verdict-3.png  buttons: ["Mute sound","Back","KwameWho holds keys to the shop?Only me.","EvidenceThe shop door lockNo scratches a","Deliver verdict","Previous step"]
captured 08-result.png  buttons: ["Mute sound","Back","Source","Source","Start my investigation","Share result (no spoilers)","Back to the courthouse"]

| screen | horizontal overflow | overlaps bottom nav | text <12px | touch targets <44px |
|---|---|---|---|---|
| 01-home-first-load | no | 0 | 0 | 0 |
| 02-home | no | 0 | 3 | 0 |
| 03-personal-hub | no | 0 | 1 | 0 |
| 04-case-intro | no | 0 | 1 | 0 |
| 05-people | no | 0 | 0 | 0 |
| 05b-people-questioned | no | 0 | 0 | 0 |
| 06-evidence | no | 0 | 0 | 0 |
| 06b-evidence-detail | no | 0 | 0 | 0 |
| 07-verdict-1 | no | 0 | 0 | 0 |
| 07b-verdict-2 | no | 0 | 0 | 0 |
| 07c-verdict-3 | no | 0 | 0 | 0 |
| 08-result | YES sw=515 (no element currently wider than 390; layout viewport innerWidth=515 stayed widened, likely by a past transient) | 0 | 0 | 1 |

[02-home] details (first items)
  tiny: span.pin-name 11px e.g. "Mill Village"
  tiny: small 11.52px e.g. "Investigate. Deduce."
  tiny: div 11.52px e.g. "The Missing Merchant"

[03-personal-hub] details (first items)
  tiny: small 11.52px e.g. "Practice mode"

[04-case-intro] details (first items)
  tiny: small 11.52px e.g. "The Court of Mysteri"

[08-result] details (first items)
  small: a.src 43x18 e.g. "Source"
[exit code: 0]
```


## Analysis notes (my reading of the outputs above; evidence listed)

- Result-screen overflow: `.stamp` uses `@keyframes stampin` from `scale(2.2)` (src/client/styles.css lines 162 and 227). Measured with CDP: during the animation the stamp's box spans x=-125 to 515 (641 px wide), the page scrollWidth is 515 and, in emulation, the layout viewport stayed at 515 afterwards. Hiding the stamp element returned scrollWidth to 390. After the animation settles, the stamp is 289 px wide and inside the screen. Whether a real phone keeps a widened viewport is not verified.
- Reason options: for 6 cases the correct reason option text starts with the same sentence as the case's missed-lead hint for a decisive evidence item, so the reason list restates undiscovered evidence. Separately, the correct reason is the uniquely longest reason option and is listed first in every case (see bias line). The client does not reorder options (grep of src/client/mystery.ts and src/server/routes/mystery.ts found no shuffle).
- Bottom nav: at scroll 0 the nav overlaps the lowest content on the people screen after a question is asked; after scrolling to the end nothing is covered (check at scroll end reports 0).

Screenshots are in `docs/proofs/mobile/` (audit.json holds the raw measurements).
