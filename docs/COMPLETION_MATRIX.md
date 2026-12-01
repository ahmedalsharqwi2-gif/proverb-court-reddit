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
| 6 | Reddit integration: daily scheduler post, menu action, install trigger | DONE (install trigger verified live 2026-12-01); cron post PENDING (first scheduled run is 00:05 UTC) | `devvit.json` cron `5 0 * * *`, `routes/menu.ts`, `routes/triggers.ts`; the install trigger created the live post in r/proverb_verdict_dev |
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
| Public test subreddit (< 200 members) | Created 2026-12-01; PUBLIC status unconfirmed | https://www.reddit.com/r/proverb_verdict_dev ; created Private, a request to change to public was submitted (Reddit said reviews take under 24 h); the mod sidebar later showed Public, not verified from a logged-out view |
| Playtested on Reddit | DONE (2026-12-01) | full flow played live as the subreddit mod: `docs/screenshots/live-reddit-choices.png`, `live-reddit-results.png` |
| Demo video (< 1 min, optional) | PENDING | optional per rules; decide after playtest |
| Devpost submission + legal attestations | PENDING (owner action) | requires Ahmed's own approval and account; never submitted by an agent |

## Known limitations (honest list)

- Verified live on a Reddit test subreddit: install-trigger post, verdict
  submission, Redis persistence of the vote, results view, streak. Not yet
  verified live: the daily cron post and multi-user vote counts (only one
  verdict exists), and the archive view.
- The Egyptian-press sources are usage attestations in news articles, not the
  printed Taymur collection; this is stated in each affected case's sources.
- Weather-lore proverbs are folklore. The app says so in every explanation; it
  never presents a proverb as a verified forecast.
