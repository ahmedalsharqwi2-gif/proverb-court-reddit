# Security review — Daily Verdict server

Scope: every server endpoint and persistent storage operation in `src/server/`, reviewed against the
acceptance checklist (identity, isolation, scoring authority, reward duplication, replay, malformed input,
storage corruption, answer-key exposure). Findings reference the automated regression suite
`src/server/routes/security.test.ts` (19 tests, run with the standard `npm run test:unit`).

Method: code review of all routes + in-process route tests against the real Hono handlers with the
in-memory Devvit fake (`tools/fake-devvit.ts`). Expectations are recomputed independently through the
engine, never taken from client-shaped payloads.

## Endpoint inventory

| Surface | File | Keys (all per-user unless noted) |
| --- | --- | --- |
| Daily mystery | `routes/mystery.ts` | `mys:s/r/l:<case>:<user>`, `mys:p:<user>`, shared: `mys:d:<case>`, `mys:lb:<case>`, `mys:wk[n]:<week>` |
| Campaign | `routes/campaign.ts` | `camp:p/s/b/r/l:...:<user>` |
| Personal adventures | `routes/personal.ts` | `mys:w:<user>`, `mys:p[slr]:<user>:...` |
| Survival | `routes/survival.ts` | `survival:<user>:...`, shared: `survival:board` |
| Duel | `routes/duel.ts` | `duel:<id>:...` (two named participants only) |
| Hoot | `routes/hoot.ts`, `mystery/hoot/store.ts` | `hoot:state:<user>`, `hoot:choice:<user>` |
| Mod menu / forms / scheduler | `routes/menu.ts`, `forms.ts`, `scheduler.ts`, `triggers.ts` | post creation only; Devvit restricts menu actions to moderators at platform level |

## Checklist results

- **User identity is derived from trusted Reddit context.** Every route resolves the player with
  `reddit.getCurrentUsername()`; no endpoint reads a username, user id or identity claim from the request
  body, query or headers. Tested: *identity comes from Reddit context only*, *client-provided identity
  fields cannot redirect a reward to another player*.
- **Client-provided identities cannot override authenticated identities.** Verdict bodies carrying
  `username`/`userId`/`as` fields score and record under the authenticated user only; the spoofed account
  shows zero progress afterwards. Tested.
- **Players cannot access another player's private world.** Sessions, reveals, boards, campaign progress,
  choices, Hoot state and profiles are keyed by the authenticated username. A second account sees a fresh
  session, no reveal, no board, unsolved steps. Tested: *two profiles share the daily case but never their
  worlds*. Live two-account verification on Reddit has **not** been performed (single test account
  available); isolation is covered by automated tests.
- **Scores are server-authoritative.** `deliver()` computes the breakdown from the server-side case and
  the stored session. Client-sent `score`, `xp`, `verdictCorrect`, `breakdown`, `profile` fields are
  ignored. Expected-vs-actual score equality is asserted for fully correct play, correct verdict with
  incomplete evidence, and incorrect verdict. Tested (3 tests).
- **Rewards cannot be duplicated.** Daily verdict: NX lock + done session; second submit → 409; XP,
  weekly score and weekly participant count increment exactly once (asserted against storage). Campaign:
  `recordSolved` only on the first correct verdict; replay + re-deliver returns `justSolved:false` and
  leaves mastery/steps byte-identical. Hoot choice: NX key, exactly-once. Duel: NX lock per player.
  Tested (4 tests).
- **Invalid case actions are rejected.** Unknown case 404; locked campaign case 403 on read and write;
  citing undiscovered evidence 400; unknown verdict/reason 400; malformed bodies 400; puzzle before its
  gate evidence 400 even with the correct answer. Tested.
- **Repeated requests are handled safely.** Re-asking a question returns the cached notebook entry and
  never double-charges the budget; re-inspecting adds no duplicate entry. Tested.
- **Concurrent updates do not corrupt progression.** Two simultaneous verdicts: exactly one 200, one 409;
  profile and weekly totals reflect a single delivery. Duel join re-reads metadata to close the
  two-joiner race. Tested for the daily verdict.
- **Daily cases remain consistent.** Both accounts receive the same `today.id` for the same date
  (asserted). Rotation is date-derived in `registry.ts` (`mysteryForDay`).
- **Secrets are not exposed.** No credentials in the repo (`.env` is gitignored; scan found no keys,
  tokens or passwords in `src/`). The built client bundle contains no solution structures
  (`grep` for `"solution"`, `answerOrder`, and the actual truth strings of the first and finale campaign
  cases against `dist/client/*.js`: zero hits).
- **Errors are handled without losing player progress.** Corrupted session/profile/reveal records fall
  back to fresh/empty defaults instead of throwing. **Defect found and fixed in this review** (below).
- **Answer keys and hidden truths are not exposed before they are earned.** `toPublic()` omits solutions,
  cipher plaintexts and fragment answer orders for every daily and campaign case (asserted over the full
  case set); puzzle specs ship only after their gate evidence is inspected; the finale board reveals only
  records from evidence the player actually inspected; locked Hoot achievements carry no name or flavor.
  Tested (2 tests + `hoot-ui.test.ts`).

## Defects found and fixed in this review

1. **Unguarded `JSON.parse` on stored records (medium — availability).** `routes/personal.ts` (4 sites),
   `routes/survival.ts` (4 sites), `routes/mystery.ts` (reveal read) and `routes/hoot.ts` (campaign
   progress read) parsed Redis records without a fallback; a single corrupted record would 500 the
   endpoint and block the player. Fixed with `parseStored` helpers / try-catch fallbacks matching the
   campaign route's existing behavior. Regression test: *corrupted sessions in personal and survival modes
   never 500* — verified to fail without the fix and pass with it.

## Known limitations (honest scope notes)

- **No application-level rate limiting.** Excessive request frequency is bounded by the Devvit platform,
  not by app code. Repetitive requests are safe (idempotent reads, NX locks, free repeat asks) but a
  hostile client could still generate write traffic at platform rate limits.
- **Two-account live verification not performed.** Only one Reddit test account exists. Isolation,
  identity and cross-account access are covered by the automated suite; the brief's live two-account
  check is documented here as not done.
- **Duel metadata is shared between the two participants by design** (invite-code model); the code is
  8 random bytes, unguessable in practice, and non-participants cannot read duel state.
- **Mod menu actions** (`post-today`, `post-case-form`) rely on Devvit's moderator-only enforcement for
  menu items; they perform no app-level role check.
- **Puzzle answers are brute-forceable through free retries (low).** A wrong puzzle answer costs nothing
  and changes nothing, so a determined player can enumerate choices (e.g. pick each scale weight in turn,
  at most 4 tries; the inn's wrong-count feedback shortens its search further). This bypasses the puzzle
  *experience* only: the finding card is never decisive evidence (`validateCase` enforces it), scoring
  draws exclusively from decisive refs, and no XP/score/reward follows from a puzzle solve. Fixing this
  would mean an attempt cost or lockout — a game-design decision, left to the owner.
- **Hidden puzzle keys are server-only by construction and by test.** Real masses, the scale answer, the
  inn's room-key truth, the confrontation crack tables, fragment order and cipher plaintext live only in
  `puzzles-v3/*.json` (server bundle). `publicSpec` projects stamps/sides, rooms/bells/records and
  statement texts only. Locked by `puzzle-security.test.ts` (route level), `case-puzzles.test.ts`
  (engine level), the v3 section of `tools/verify/leaks.ts`, and a `dist/client` bundle grep in
  `tools/verify/run-all.sh` (`docs/proofs/output/bundle-leaks.txt`).
