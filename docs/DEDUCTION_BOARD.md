# Deduction board: design note and integrator hooks

Scope: `src/shared/deduction.ts`, `src/shared/deduction-scoring.ts` (+ tests), `src/client/deduction/*`, demo in `tools/`. No engine or route edits. Free, no external services.

## What the player can do
All by tapping. Dragging from the grip is an optional shortcut for the same actions (pin tray, folders, timelines).
- **Connect** a statement (`q:`) to an object (`e:`) ("backs"). Only discovered refs.
- **Mark a clash**: only the player does it, by an explicit action. No function in the code creates one. Wrong pairs cost points, so nothing is free.
- **Compare timelines**: up to 3 player-built timelines, reorder with up/down buttons, compare two. Output is only about the player's own ordering ("different order", "only in A"), never the truth.
- **Ideas**: one per verdict, with a reason and cited support. Reject (optionally "because of" a clue), reopen, choose the leading idea. Only the leading open idea is submitted.
- **Pin** up to 6, **folders** up to 5 (a clue sits in one folder), unplaced-clue markers (Gentle/Standard only).
- **Hoot hint** on request (level 1 nudge, 2 narrower, 3 names the player's own unchecked items). Hints read only the player's board and public case data. They cannot name a verdict, reason, clash or decisive clue because none is an input.

## Scoring (`scoreDeduction`, still out of 100)
| Part | Rule |
|---|---|
| Verdict 50 | Verified (right + cites 2 decisive) 50; cites 1: 38; cites none but holds 2+: 25; right with almost nothing found: 15 (a guess); wrong 0 |
| Reasoning 30 | Reason 15 + clashes 15 as today, but both are halved unless at least 1 decisive item is cited |
| Evidence 20 | As today: per decisive item cited, a wrong citation takes half an item |
| Hints | First free, then 2 each, max 6 off. Never below 0 |
Checks in tests against all real cases: perfect cited play equals the engine's current total (100); random play never scores above the current engine; citing more decisive items never lowers the score; a guess always scores below a 2-item proof.

## Difficulty and fairness
- Tier (`gentle|standard|sharp`) changes only help: hint cap 3/2/1 and unread markers. It never changes the solution, evidence, questions, option order, or points (tested).
- `effectiveTier(mode, requested)`: daily and weekly are always Standard whatever the client sends. Personal and campaign may choose.
- Everyone gets the same case, same points, same hint rules in the shared daily. Ranking: `compareRanks` = total, then fewer hints, then earlier delivery.
- Server owns: hint counter, tier, discovered refs, score. The client count is display only. Cited refs must be in the server notebook (`scoreDeduction` rejects otherwise).

## Hooks the integrator must wire
1. **Board storage**: `PUT /api/mystery/board` body `{board}`. Build `BoardContext` from the case and the server session: `known = new Set(session.notebook.map(n => n.ref))`, `verdictIds`, `reasonIds`, `maxSupport`, `maxContradictions`. Call `validateBoard(raw, ctx)`; store `result.board` per user and case; reject with 400 on `!ok`. Reject if `session.done`. Return the stored board in `GET /api/mystery/:id` (new optional field `board`, plus `hintsUsed`, `tier`).
2. **Hint route**: `POST /api/mystery/hint` (no level, no count in the body). Server: `tier = effectiveTier(mode, storedTier)`, `d = hintDecision(tier, session.hintsUsed)`; if `!d.allowed` return 409 with `d.reason`. Else load the stored board, build `HintView` from `toPublic(case, flags)` plus the notebook refs, `hint = boardHint(view, board, d.level)`, increment `session.hintsUsed` (persist before replying, so a refresh cannot undo it), return `{hint, hintsUsed}`. Add `hintsUsed?: number` to `MysterySession` (types file is outside this patch).
3. **Verdict route**: replace the inline math in `deliver()` after its existing validation with `scoreDeduction(c.solution, known, {verdictId, reasonId, support, contradictions}, {hintsUsed: session.hintsUsed, tier})`. Map `score` straight into `MysteryReveal.breakdown` (it extends `ScoreBreakdown`; extra fields `verdictTier`, `citedDecisive`, `hintPenalty` are optional to show). Keep the engine's missed-leads code. The request shape is unchanged, so old clients still work. Optionally build the submission server-side from the stored board with `toSubmission` (prefer this for the daily: the client cannot send a different board than the one validated).
4. **Leaderboard**: sort with `compareRanks({total, hintsUsed, at})`.
5. **Client**: `mount(root, {mystery, notebook, tier, board, hintsUsed, onChange, requestHint, onSubmit, hootBase})`. `onChange` debounced to the board route. `requestHint` calls the hint route and returns `{ok:true, hint, hintsUsed}` or `{ok:false, message}`. `onSubmit(submission)` posts to the existing verdict route. Import `deduction.css` comes with the component. The onboarding scoring text (`mystery.ts` ~L445) should be updated to the table above.
6. Personal tier already exists (`world.ts` `Tier`); the literals match, so pass `world.tier` through `effectiveTier('personal', tier)`.

## Demo and checks
`node tools/deduction-demo-build.mjs`, serve the repo root, open `tools/deduction-demo.html?seed=1&tab=links` (also `tier=`, `hints=`). `node tools/deduction-shots.mjs` writes `docs/deduction/*-360.png|*-390.png` and `audit.json` (no horizontal overflow, no tap target under 44 px, no text under 12 px, transitions 0s with reduced motion on). Unit: `node --experimental-strip-types --test src/shared/deduction.test.ts`.
