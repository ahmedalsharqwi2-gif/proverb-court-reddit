# Completion matrix

> SUPERSEDED 2026-12-02 by `FINAL_RELEASE_MATRIX.md`. This file is kept for
> history; its status entries below are historical and no longer authoritative.

Legend: DONE = verified with the evidence linked; PENDING = not started or
blocked on an external step; date = when the evidence was produced.

## Build requirements

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Devvit Web app, free tier only | DONE (2026-12-01) | `@devvit/web` 0.15.4, Hono, Redis; no paid services anywhere |
| 2 | Daily game: one case per day, UTC reset | DONE (2026-12-01) | `src/shared/rotation.ts`; unit tests "rotation is stable within a day", "day 0 picks the first case" |
| 3 | Core gameplay: fictional scenario + evidence cards + 3-4 proverb options + verdict + explanation + sources + difficulty | DONE (2026-12-01) | `src/shared/types.ts`, 30 cases in `src/shared/cases.json`; screenshots |
| 4 | Content system: >= 30 validated, sourced cases; nothing invented | DONE (2026-12-01) | 30 cases, 41 proverbs, each verbatim-verified against its sources by `tools/build_cases.py` (fails the build on mismatch); see `docs/CONTENT.md` |
| 5 | Deterministic daily selection | DONE (2026-12-01) | `caseForDay` = epoch + modular index; seeded per-case option shuffle |
| 6 | Reddit integration: daily scheduler post, menu action, install trigger | DONE (2026-12-02) | `devvit.json` cron `5 0 * * *`, `routes/menu.ts`, `routes/triggers.ts`; the daily case for 2026-12-02 UTC ("The Missing Savings Pool") was delivered and locked live on r/proverb_verdict_dev (build 0.1.2): "Verdict delivered. Score 0/100. One scored attempt per case." |
| 7 | Social mechanics: community distribution, streak, reasoning tags, archive | DONE (live, 2026-12-01; archive view not yet exercised live) | `core/store.ts`; a real verdict was submitted on Reddit and the results showed 1 verdict, reasoning tag, streak 1 day, next-case countdown: `docs/screenshots/live-reddit-results.png` |
| 8 | Visual design: readable on mobile + desktop, courtroom identity | DONE (2026-12-01) | real renders in `docs/screenshots/` (390px and 1280px, case/results/splash) |
| 9 | Security: no answer leakage before verdict, no secrets in repo | DONE (2026-12-01) | `toPublic()` strips answer/explanation/sources; reveal gated; repo grep: no secrets |
| 10 | Testing: types + unit tests pass | DONE (2026-12-01) | `tsc --build` clean; `node --test` 9/9 pass (rotation, streak, content integrity) |
| 11 | Docs: README, architecture, content, compliance | DONE (2026-12-01) | this file + README.md, docs/ARCHITECTURE.md, docs/CONTENT.md, docs/COMPETITION_COMPLIANCE.md |
| 12 | No fabricated results, tests, screenshots, or deployment claims | DONE | screenshots are real renders of the built client (mock mode, labeled); all "live" items below are marked PENDING until verified |

## Hackathon delivery requirements

| Requirement | Status | Notes |
|---|---|---|
| Public GitHub repo with README | DONE (2026-12-01) | https://github.com/ahmedalsharqwi2-gif/proverb-court-reddit |
| Working Devvit app (uploaded) | DONE (2026-12-01) | app `proverb-verdict`: https://developers.reddit.com/apps/proverb-verdict ; upload log ended "Finishing upload... done" |
| Public test subreddit (< 200 members) | DONE (2026-12-02) | https://www.reddit.com/r/proverb_verdict_dev ; sidebar shows Public |
| Playtested on Reddit | DONE (2026-12-01) | full flow played live as the subreddit mod: `docs/screenshots/live-reddit-choices.png`, `live-reddit-results.png` |
| Demo video (< 1 min, optional) | PENDING | optional per rules; decide after playtest |
| Devpost submission + legal attestations | PENDING (owner action) | requires Ahmed's own approval and account; never submitted by an agent |

## Known limitations (honest list)

- Verified live on r/proverb_verdict_dev: install-trigger post, daily case
  delivery + one-attempt lock, verdict submission, Redis persistence, results
  view, streak, survival, duel hall, personal adventure (2026-12-02, 0.1.2).
  Not yet verified live: multi-user vote counts and two-account isolation
  (no second Reddit account available); automated isolation tests stand in,
  labeled as automated.
- The Egyptian-press sources are usage attestations in news articles, not the
  printed Taymur collection; this is stated in each affected case's sources.
- Weather-lore proverbs are folklore. The app says so in every explanation; it
  never presents a proverb as a verified forecast.

## V4 "immersive adventure" status (updated 2026-12-02, local evidence only)

Everything here was verified locally: unit tests (`npm run test:unit`, 55 pass / 0 fail at commit 7627fbc),
`tsc --noEmit`, `vite build`, the synthetic multi-player simulation (`tools/sim-personal.ts`, fake Redis, not real
Reddit) and headless-Chrome renders at 390x844 (mock mode). Nothing from V4 is deployed or tested on real Reddit.
Version 0.0.4 is on r/proverb_verdict_dev only; r/DailyVerdict is still on 0.0.3.

| V4 item | Status | Evidence / honest note |
|---|---|---|
| Illustrated city map as the hub, travel, locked districts under gates/fog, real progress | DONE locally | Map hub with "Today's case" pin, 0.75 s zoom travel, fogged districts read from personal progress (commit 4cdfda1, adbcdac). Renders in `/downloads/v3` (not committed). |
| Vertical slice: shop scene, hotspots, hints, accessible list, witness encounters, notebook, verdict, unlock card | DONE locally for ONE case (mystery-001) | Only mystery-001 has a scene file (`art/scenes/mystery-001.json`) and large witness sprites. Every other case uses the list/grid view with portraits. |
| Other scenes (marketplace, inn, harbor, archive, courtyard, workshop) | NOT BUILT | Muse backdrops (market, inn, harbor, court) are used only as case-intro banners (2830009), not as hotspot scenes. |
| Personal world: per-player state, persistence, per-player generated cases | DONE locally | `src/shared/world.ts`, `src/server/routes/personal.ts`; `tools/sim-personal.ts` ALL PASSED: refresh keeps the same case, players get different first cases, no repeat of finished cases, no ranked XP leakage, reconnect returns an identical world. |
| Generated cases: truth first, validated for solvability | DONE locally | 5 templates; `tools/test-procedural.ts` PASS (180 cases, but only 15 distinct titles and 19 intros shared between two sample players, so variety is thin); the registry test checks every hand-written case for solvability, leaks and a 100-point optimal path. |
| Branching story, recurring characters, persistent consequences, side quests | MINIMAL VERSION DONE locally (UI not yet visually verified) | `src/shared/story.ts`, `/api/personal/decide`. One mercy/firm decision per finished case, stored per player. It changes the next case pool (curated vs generated), the letter and character (Clerk Wafaa / Inspector Tarek), a relationship score, an optional side quest offered after 2 matching decisions (can be declined) and an earned title. `tools/sim-story.ts` ALL PASSED (synthetic): two profiles with equal skill and opposite decisions get different cases, letters, side quests. Still NOT built: hidden motives, interconnected campaign, multiple endings, courtroom customization. |
| Two independent profiles with meaningfully different adventures | PARTIAL | Isolation and different case sequences are verified (synthetic). Story-level difference is not built (row above). Real-Reddit two-account test not done: needs a second Reddit login. |
| Mobile corrections | PARTIAL, DONE locally | Header, sound button, chips, stepper, desk background, varied case backdrops, 112 px witness portraits (2830009). Not re-audited on a real phone. |
| Environmental animation | PARTIAL | CSS only: Ken Burns on stage backdrops, lamp light pulse, fog drift, pin pulse, Hoot breathing/blink, gavel/stamp/door transitions. No moving curtains, birds, harbor water or market activity. |
| Content: hand-written cases with sources | DONE locally, 113 cases | Provenance in `docs/provenance/`. Each proverb source was re-fetched; dead links were replaced (132, 133, 137, 138) or dropped (124 second source). Skipped as same-idea or exact duplicates: 123 (first and Georgian drafts), 125, 130 (first draft); see `docs/provenance`. |
| First-time onboarding and info panels | DONE locally | 797b57e; seen-flag `dv-onboarded-v1`. |
| Performance: first personal state call | DONE locally | 5.2 s to about 10 ms (1612ba3). Real Reddit latency not measured. |
| Real-Reddit playtest | DONE (2026-12-02, build 0.1.2) | Full Season One campaign played live as u/OkLimit6592 on r/proverb_verdict_dev: 8/8 cases 100/100, 7/7 Seal Marks + seal_8, Book of Wisdom 8/8, endings E1 + E5 verified by name. See the live-verification section below. |
| Recorded gameplay video | PENDING | Handled by a separate harness agent. |

## V5: The Lost Book of Wisdom (in progress)

| V5 item | Status | Evidence / honest note |
|---|---|---|
| Campaign engine: saved flags, requires/sets gating, Seal Mark cards, per-case choices, when-filter (cases 7/8), palace gate (>=4 of seal_1..7), endings E1-E4, mastery | DONE locally, engine + data only (no campaign UI/routes yet) | `src/server/mystery/campaign.ts`, `src/shared/campaign-types.ts`; `campaign.test.ts`: validateCampaign clean, walkthrough (gating, choices, seals, palace, ending), per-flag-combo solvability, mastery transitions. seal_7 counts toward the gate if the card was inspected before the case-7 verdict (plain reading of the rule; flagged to Sanad for confirmation). |
| Season One content: 8 cases + campaign.json + pages/themes | DONE locally, validated | `src/server/mystery/campaign/`; validateCase on all 8 + per-combo solvability (4 flag combinations on 7/8, same per-character question counts). mystery-122/117 optimal scores verified unchanged at 100 before and after the Seal Mark card (old files replayed from git). |
| Campaign cases out of all pools | DONE locally | mystery-117/122 removed from the daily rotation (`MYSTERIES` now 111); test asserts no campaign case id appears in the rotation. Rotation-length change shifts which case is "today" only for installs after this lands; the public sub still runs 0.0.3. |
| Fragment puzzle (case 3) and substitution cipher (case 5) | DONE locally, server-authoritative | `solveFragmentPuzzle`/`solveCipher` in `engine.ts`; the client sends fragment ids or decoded text, never a "solved" flag. Cipher gated on inspecting its evidence (`requiresEvidence: key`). |
| Book of Wisdom: per-player payload contract + builder | DONE locally, server side | `src/shared/book.ts`, `src/server/mystery/book.ts`; missing pages carry NO text (id + chapter only); recovered pages carry original wording, translation, meaning, language, sources, recovery date, mastery. Builder uses case-file wording (matches the reveal); content records staged at `src/server/mystery/book/content.json` with reviewStatus 'draft' until the source re-fetch pass. |
| Book content records (43) | DRAFT (final Sanad set, 61b78d7) | s1-03 unified (K-Plaza natural + Proverbary literal), 123/137/138 sources replaced, 132/133 replaced; 117 + s1-08 kept by Sanad pending web_fetch verification; reviewStatus stays 'draft' until that pass. |
| D verification round 2 fixes | DONE (61b78d7) | 6 leak rewrites (leaks.ts 0 failures, 119 cases / 6244 checks); serve-time verdict/reason shuffle (daily: per-case seed identical for all players; personal/survival: per-user; duel: per-duel); CSS: stamp overflow clip + peak scale 1.5, 12px font floor, 44px source-link targets, notebook tab nowrap, bottom-nav padding; palace replay hole fixed (recordSeal calls maybeOpenPalace; campaign-repo 0/256 stuck after replayed seal). |
| Generator templates t6-t11 | REGISTERED (61b78d7) | TEMPLATES map incl. coded-tally via generateCipherCase; personal pool still gated to the 5 original templates (LIVE_TEMPLATES) pending human review of generated output. |
| Hoot arc contract + art | STAGED (61b78d7) | src/shared/hoot-types.ts + src/server/mystery/hoot/content.json (Sanad corrected arc; hoot-consistency 240/0 against the shipped file) + store.ts skeleton + 9 Muse .webp in src/client/public/hoot/. Four parallel builders briefed (state+hints+share, confession+choice, achievements+E5, campaign routes/UI+Book UI). |
| PlayerWorld campaign state | DONE locally | WORLD_VERSION 3, migration keeps prior progress; `campaign` field added. |
| Book UI (P2) + Muse art integration | NOT BUILT (next) | P2 files received (`src/client/book/`), Muse batches 1-2 + deduction board received; wiring and visual verification pending. |
| Compliance doc vs live Devpost rules | DONE (2026-12-02) | `docs/COMPETITION_COMPLIANCE.md` rewritten from the verifier's live fetch; open items listed (Devvit Rules/Terms read, public sub or devvit-dev-bot, judge access through Dec 16, text description, asset coverage, final rules recheck). |

## Final gameplay depth round (2026-12-02, branch feature/v3-puzzles-integration)

All rows verified locally (dev server, headless browser at 390 px unless noted). Nothing here is deployed to Reddit yet. No human playtest has been run.

| Item | Status | Evidence |
|---|---|---|
| Case puzzles 1-8 (scale, harbor timeline, documents, inn, marks, seals, confrontation, finale board), server-checked, content gated by inspected evidence | DONE locally | `src/server/mystery/case-puzzles.test.ts` (7 tests), screenshots sent to the parent (puzzle sheets) |
| Finale board lists only records the player inspected | DONE locally (c8d9b3f) | unit test "finale board only lists records from evidence the player inspected"; UI re-verified in the 19-card full state (replay-opened cases, all gated evidence inspected) |
| Wisdom lens on all 8 campaign cases (on request, not evidence) | DONE locally | `validateCase` check, lens screenshot |
| Deduction board + fairer scoring + server hint counter (campaign cases only) | DONE locally (c1ddead) | `src/shared/deduction.test.ts` 21 pass; scoring-golden 21/21; real-UI play-through of case 122: board tab to verdict to 85/100 (screens bp-ideas, bp-result). Daily/personal/duel have no Board tab yet; leaderboard tie-break by hints not wired |
| Mobile overlay scroll fix | DONE (635640a) | patch from the mobile audit; 360 px nav shows 4 tabs in one row (board-360.png) |
| Book of Wisdom records | 56 DRAFT | 13 Sanad pages added, 9 revised; book-check data failures 0; 18 of 113 source URLs do not return 2xx for the checker (mostly 403 bot blocks); proverbs 016 and 019 need a browser check; 132/133 and s1-08 Cervantes still 404/403 |
| Interactive conspiracy board (zoomable cork board, zones, hub, red strings, tray, focus panel, list fallback, solve light-up) | DONE locally (634137d, 8fb3367) | real-UI screenshots at 390px and 360px: bd-pinned, bd-solved, bd-board0, bd-list (pin flow, strings, 3 honest records stay, list view) |
| "What you learned" lines (one per case, ruling screen + recovered Book page) | DONE locally (634137d) | `reveal.learned` verified server-side on case 122; text from Sanad's bundle (one line per case by product call) |
| Evidence art: painted webp + 59 original SVG props, all 68 campaign evidence ids covered | DONE locally (8fb3367) | `tools/audit-ev-art.mjs` 68/68; evArtSrc() fallback wired into board cards and mystery.ts; SVGs visible in board tray screenshots |
| Hoot mood layer (concern/hesitation/regret/relief/pride) + achievements/Book/lens polish | Triggers WIRED (79393ae) | concern on last question, hesitation on verdict-screen open (verified live via DOM poll), pride/regret after the server reveals the ruling, puzzle-overlay concern/relief; hootChirp rides each played feeling. Not wired: Book-page pride (no sprite on that screen), case-open stakes line (no grounded trigger). Reduced motion: pose swap only |
| Puzzle modal double title/prompt | FIXED (634137d) | in-card copies removed (board/docs/marks/seals); modal header renders both |
| Brass balance puzzle: inline-SVG balance, gradients, counter-rotating pans, stacked weight discs; server still computes every tilt | DONE locally (c3bb7d8, sign fix 6576892) | real-UI at 390px: level beam, loaded pans, 8v1 weigh shows heavier pan visibly lower; rotation direction caught inverted in review and fixed (6576892) |
| Sound pack: 12 synthesized SFX + 4 district loops wired (scale, confront, inspect, Book turns, finale revelation sting, ambience toggle + district beds) | DONE locally (038a518, c3bb7d8) | synthesized and MEASURED ONLY - nobody has listened to them; sample `/downloads/sfx-sample-6ab6eb15.wav`; mountSoundControls not used (existing SVG buttons kept) |
| Unit tests | 199 pass, 0 fail (79393ae) | `npm run test:unit` |
| Real human playtest | NOT DONE | needs real players |
| Fresh Reddit post and deploy of this branch | NOT DONE | needs an explicit go |
| Videos | NOT DONE | Video B on hold |

## Season One campaign: live verification on real Reddit (2026-12-02, build 0.1.2, r/proverb_verdict_dev, account u/OkLimit6592)

All evidence is real Reddit screenshots (`cloud-browser-20261202-*.png` in the audit package); automated items are labeled automated.

| Item | Status | Evidence |
|---|---|---|
| Case 1 scale puzzle (weighing, wrong-then-right path) | DONE | 100/100; wrong placement produced meaningful imbalance feedback without revealing the answer |
| Case 2 timeline puzzle | DONE | 100/100; wrong order rejected with a logical contradiction, correct order accepted |
| Case 3 document reconstruction | DONE | 100/100; fragment order + altered marks |
| Case 4 inn/board puzzle | DONE | 100/100; wrong key assignment rejected |
| Case 5 substitution cipher | DONE | 100/100; decoded text submitted, server-side check |
| Case 6 Seal Marks puzzle | DONE | 100/100; incomplete answer silently rejected, completed answer accepted (screenshot 162209) |
| Case 7 confrontation puzzle + flag page_filed | DONE | 100/100 (162810); flag live-verified in Halloway flag-gated dialogue and evidence alternates |
| Case 8 deduction-board puzzle + flag key_shared | DONE | 100/100 (163412); correct strand mapping first try; key_shared re-confirmed in Halloway dialogue |
| Book of Wisdom 8/8 pages | DONE | all 8 pages displayed (163616); page-8 note appeared only after case 8 (163608) |
| Ending E1 "The Open Ledger" | DONE, by name | E1 card + "ACHIEVEMENT UNLOCKED: Second Perch" + hoot_path outcome line (163741); hoot_path "Stay at my shoulder." confirmed on the permanence dialog (163726) |
| Ending E5 "The Unwritten Page" | DONE, by name | bonus card after E1 (163755): all-8-seals + hoot_path gate passed |
| Cinematic ending sequence | DONE | 8/8 epilogue frames incl. Hoot confession (163637) and "teacher's worst forgery" (163654) |
| Daily case delivery + one-attempt enforcement | DONE | 2026-12-02 daily locked after verdict: "One scored attempt per case"; ruling breakdown Verdict 0/50, Reasoning 0/30, Decisive 0/20 for a wrong verdict (163904) |
| Survival / duel / personal adventure / Quick Verdict | DONE (load + behavior) | 163917, 163926; adventure isolation copy "Results here never touch the daily, weekly or ranked boards" |
| Proverbs / Book integration review | DONE | docs/PROVERBS_BOOK_REVIEW.md: 8/8 page-case matches, 8/8 proverb text matches, sources 2/2 per page, one cosmetic wisdomNote theme-label mismatch (case 8) logged |
| Hidden weights/answer keys never reach the browser before solve | DONE (automated) | leaks verifier exit 0 incl. v3 public specs + client bundle grep |
| Server owns weighing/scores/rewards; answer-inference + attempt-count tampering | DONE (automated) | 19-test security suite + scoring-golden verifier exit 0; live wrong-verdict scored 0/100 server-side |
| Concurrent double verdict, no duplicate rewards | DONE (automated) | race test in the security suite; live re-entry shows "Verdict delivered" lock |
| Corrupt records fail safe | DONE (automated) | corrupt-state tests in the security suite |
| Two-account live isolation | PENDING | needs a second Reddit account; automated isolation tests stand in, labeled automated |
| Puzzle brute-force oracle | LOW, documented | scale-pick oracle documented in SECURITY_REVIEW.md; accepted as LOW |

## Known issues for the audit notes

- Cosmetic: stale card-detail `.overlay` elements can stack over later screens; dismissible, no score impact.
- Cosmetic: case 8 wisdomNote theme label does not match its referenced pages' themes (see PROVERBS_BOOK_REVIEW.md section 4).
