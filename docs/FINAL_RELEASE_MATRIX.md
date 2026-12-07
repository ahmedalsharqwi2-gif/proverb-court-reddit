# Final release matrix — Daily Verdict: The Lost Book of Wisdom

Single authoritative status document. It supersedes `COMPLETION_MATRIX.md`,
which is kept for history and marked as such. Compiled 2026-12-02 against:

- Branch: `feature/v3-puzzles-integration`
- HEAD commit: `c92366d`
- Live build on r/proverb_verdict_dev: `0.1.2` (deployed from `e2aade2`)
- HEAD is ahead of the live build; an RC deploy follows the regression gate.

Evidence labels: **LIVE** = verified on real Reddit (r/proverb_verdict_dev,
2026-12-02, account u/OkLimit6592, build 0.1.2, screenshots
`cloud-browser-20261202-*.png`). **AUTO** = automated tests/verifiers.
**LOCAL-UI** = real-UI render in a headless browser against the dev server.

## 1. Preserved achievements (brief §1)

| Feature | Status | Evidence |
|---|---|---|
| All 8 Season One cases | DONE | LIVE: 8/8 played to 100/100 on 0.1.2 |
| 8 distinct interactive puzzles (scale, timeline, documents, inn keys, cipher, seal marks, confrontation, finale board) | DONE | LIVE: each solved on 0.1.2; AUTO: `case-puzzles.test.ts`, engine `solvePuzzle` server-authoritative |
| Hoot arc + Judge Thorne narrative | DONE | LIVE: full epilogue incl. confession; AUTO: `hoot-consistency` verifier 240 checks |
| Book of Wisdom | DONE | LIVE: 8/8 pages displayed, page-8 note gated to case 8; content: 56 records, `reviewStatus: draft` pending the source re-fetch pass (§B2 below) |
| Endings E1–E5 | DONE | LIVE: E1 "The Open Ledger" and E5 "The Unwritten Page" verified by name; AUTO: `endingFor` covers every E1–E4 choice combination and null cases; wrong finale verdict yields no ending (`campaign.test.ts` @ c92366d) |
| Daily Verdict (one case/day, UTC reset) | DONE | LIVE: 2026-12-02 daily delivered, locked after verdict ("One scored attempt per case"); cron `5 0 * * *` first real fire expected 2026-12-03 00:05 UTC (wake scheduled to verify) |
| Personal adventures | DONE | LIVE: load + behavior; AUTO: isolation sims; 5 active procedural templates |
| Survival mode | DONE | LIVE: load + behavior on 0.1.2 |
| Duel mode | DONE | LIVE: duel hall on 0.1.2 |
| Server-authoritative scoring | DONE | AUTO: 19-test security suite + scoring-golden verifier; LIVE: wrong verdict scored 0/100 server-side |
| Persistent player progression | DONE | LIVE: campaign state, seals, Book, endings persisted across sessions on 0.1.2 |
| Evidence artwork + visual identity | DONE | AUTO: `audit-ev-art.mjs` 68/68 evidence ids covered; LIVE: renders on 0.1.2 |

## 2. Reconciled counts (brief §2 — these replace every older number)

| Item | Authoritative value | Supersedes |
|---|---|---|
| Validated cases | **119** (111 rotation + 8 campaign; every case passes `validateCase` + solvability + leaks) | "30 cases", "113 cases" |
| Procedural templates | **10 registered, 5 active** (`LIVE_TEMPLATES` in `procedural.ts`; the other 5 stay gated pending human review of generated output) | "t6–t11 registered" |
| Unit tests | **242 pass / 0 fail** @ c92366d (97 server + 145 shared), historical; current head 0e21d67 ran 280 tests, 279 pass, 1 skipped, 0 fail on Dec 7 | "9/9", "55 pass", "199 pass" |
| Verifiers | **7 exit 0**: campaign-repo, campaign-real, leaks, solvability, scoring-golden, hoot-consistency, personal-adventures | — |
| Campaign deployment | **LIVE on 0.1.2** | stale "engine + data only, no UI/routes" |
| Book of Wisdom UI | **Built and LIVE-verified** | stale "NOT BUILT" |
| Puzzle deployment | **LIVE on 0.1.2** | stale "DONE locally, not deployed" |
| Sound | 12 synthesized SFX + 4 ambience loops (6 district mappings), Web Audio at runtime, **no audio files**; unused legacy `.ogg` files removed @ HEAD. Measured only — human listening QA still pending (§B3) | — |

## 3. Security (brief §3)

| Item | Status | Evidence |
|---|---|---|
| Answer keys / hidden weights never reach the client before solve | DONE | AUTO: leaks verifier incl. dist/client bundle scan @ 4e7b4c5 |
| Server owns weighing, scores, rewards | DONE | AUTO: security suite + scoring-golden; LIVE: 0/100 wrong verdict |
| Concurrent double verdict / duplicate rewards | DONE | AUTO: race test; LIVE: re-entry lock |
| Corrupt records fail safe | DONE | AUTO: corrupt-state tests |
| Mutation rate limiting | DONE @ 4e7b4c5 | `src/server/core/ratelimit.ts` (90 mutating req/min/player, fail-open, GETs free) + tests |
| Scale-pick anti-guessing | DONE @ 4e7b4c5 | a pick is judged only for weights actually weighed (`weighs` session field) |
| Oversized payload rejection | DONE @ 4e7b4c5 | test in security suite |
| Moderator-only actions | DONE | `devvit.json` `forUserType: moderator` |
| Two-account live isolation | PENDING (external) | needs a second Reddit account; AUTO isolation tests stand in, labeled automated |

## 4. Open items (honest, nothing hidden)

1. **Proverb source re-verification (B2): DONE 2026-12-02** — see `docs/PROVERB_SOURCE_REVERIFICATION.md`. All 18 non-2xx URLs are live (crawler-blocking, not dead); the 5 priority records (016, 019, 132, 133, s1-08) are content-verified verbatim; zero replacements needed. Book records stay `reviewStatus: draft` — flipping them is the content owner's call.
2. **Audio listening QA (B3)**: SFX/ambience are synthesized and measured; no human has listened yet.
3. **Human playtest (brief §10)**: not run; no testers available to the agents. A spoiler-free playtest guide + measurement sheet will document this limitation.
4. **Two-account live isolation**: blocked on a second Reddit account (Ahmed/parent action).
5. **Cron first-fire verification**: one-shot wake set for 2026-12-03 to confirm the 00:05 UTC daily post.
6. **RC deploy of HEAD to r/proverb_verdict_dev**: after the regression gate; r/DailyVerdict stays untouched.
7. **Demo trailer**: in production against the 55-second beat sheet (brief §13), due Dec 3 evening.
8. **Devpost submission + legal attestations**: owner action only; an agent never submits.
