# Completion matrix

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
| 6 | Reddit integration: daily scheduler post, menu action, install trigger | DONE (code, 2026-12-01) / PENDING live verification | `devvit.json` cron `5 0 * * *`, `routes/menu.ts`, `routes/triggers.ts`; live posting requires playtest |
| 7 | Social mechanics: community distribution, streak, reasoning tags, archive | DONE (code, 2026-12-01) / PENDING live verification | `core/store.ts`, results + archive views; first-answer-only lock |
| 8 | Visual design: readable on mobile + desktop, courtroom identity | DONE (2026-12-01) | real renders in `docs/screenshots/` (390px and 1280px, case/results/splash) |
| 9 | Security: no answer leakage before verdict, no secrets in repo | DONE (2026-12-01) | `toPublic()` strips answer/explanation/sources; reveal gated; repo grep: no secrets |
| 10 | Testing: types + unit tests pass | DONE (2026-12-01) | `tsc --build` clean; `node --test` 9/9 pass (rotation, streak, content integrity) |
| 11 | Docs: README, architecture, content, compliance | DONE (2026-12-01) | this file + README.md, docs/ARCHITECTURE.md, docs/CONTENT.md, docs/COMPETITION_COMPLIANCE.md |
| 12 | No fabricated results, tests, screenshots, or deployment claims | DONE | screenshots are real renders of the built client (mock mode, labeled); all "live" items below are marked PENDING until verified |

## Hackathon delivery requirements

| Requirement | Status | Notes |
|---|---|---|
| Public GitHub repo with README | PENDING push | repo content ready locally |
| Working Devvit app (uploaded) | PENDING | needs `devvit login` (interactive) + `devvit upload` |
| Public test subreddit (< 200 members) | PENDING | created during playtest phase |
| Playtested on Reddit | PENDING | `devvit playtest` after login |
| Demo video (< 1 min, optional) | PENDING | optional per rules; decide after playtest |
| Devpost submission + legal attestations | PENDING (owner action) | requires Ahmed's own approval and account; never submitted by an agent |

## Known limitations (honest list)

- Live Reddit behavior (cron posting, Redis persistence, vote counts) is
  verified in code and unit tests but not yet on a live subreddit.
- The Egyptian-press sources are usage attestations in news articles, not the
  printed Taymur collection; this is stated in each affected case's sources.
- Weather-lore proverbs are folklore. The app says so in every explanation; it
  never presents a proverb as a verified forecast.
