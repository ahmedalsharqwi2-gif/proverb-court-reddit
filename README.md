# Daily Verdict

A daily Reddit game: one fictional weather case, a handful of real proverbs from
around the world, and your verdict on which saying the evidence fits best.

Built for the **Reddit Game of the Day Hackathon** (Devvit Web). Entry category:
daily game. Free and open source (MIT).

## The game

Every day at 00:00 UTC a new case opens. A case is a short fictional weather
scene ("mid-January in Cairo, seven nights below 10C...") with 2-3 evidence
cards. Four candidate proverbs are on the docket. Every one of them is a real,
sourced weather saying; exactly one matches the day's evidence. You pick your
verdict, optionally say *why* (experience / pattern / logic / gut), and then see
the court record: the fitting saying, an explanation with its sources, how the
community voted, and your current streak.

Missed days are not lost: the archive lists every past case and you can open
its court record (reveal only; verdicts close at the next midnight UTC).

## Content provenance (the differentiator)

Nothing in the case files is invented lore.

- Egyptian Coptic-calendar proverbs and the two British anchors come from
  press-verified claims (Al-Masry Al-Youm, Al-Tareeq, Youm7, BBC Newsround,
  Met Office), each recorded with its URL in the case file.
- All other proverbs come from Richard Inwards, *Weather Lore*, 3rd edition
  (London: Elliot Stock, 1898, public domain), with the attribution Inwards
  printed (France, Cornwall, Spain, Scotland, China, ...). Every quoted line is
  machine-verified verbatim against two independent scans of the book
  (`tools/build_cases.py` refuses to build on a mismatch).

Explanations frame every proverb as traditional lore, never as a verified
weather fact. Where two real sayings conflict (France's two February-rain
sayings; the French and Spanish cold-April sayings), the case says so and asks
which one the evidence matches.

See `docs/CONTENT.md` for the full sourcing rules and pipeline.

## Tech

- Devvit Web (`@devvit/web` 0.15.4), server: Hono on Devvit, storage: Devvit Redis.
- Client: vanilla TypeScript web views (splash + game), built with Vite.
- Daily rotation: deterministic, UTC-midnight reset (`src/shared/rotation.ts`,
  day 0 = 2026-12-01 UTC). One post per day via scheduler (`daily-post`,
  00:05 UTC) plus a moderator menu action to post today's case manually.
- No secrets in the repo; no network calls beyond Devvit's own APIs.

## Develop

```bash
npm ci
npm run test:types   # tsc --build
npm run test:unit    # node:test unit tests (rotation, streak, content integrity)
npm run build        # vite build -> dist/
npm run dev          # devvit playtest (requires devvit login)
npm run deploy       # type-check + unit tests + devvit upload
```

`tools/build_cases.py` regenerates `src/shared/cases.json` from the source
scans and verified claims, re-checking every proverb against its sources.

Local visual check without Reddit: serve `dist/client/` and open
`game.html?mock=1` (unanswered) or `game.html?mock=2` (results). The mock path
is only compiled into the client for local screenshots and never talks to any
API.

## Screenshots

Real renders of the built client in local mock mode:

| | mobile (390px) | desktop (1280px) |
|---|---|---|
| Case | docs/screenshots/case-mobile.png | docs/screenshots/case-desktop.png |
| Verdict + community results | docs/screenshots/results-mobile.png | docs/screenshots/results-desktop.png |
| Splash | docs/screenshots/splash-mobile.png | |

## Docs

- `docs/ARCHITECTURE.md` - app structure, data model, rotation and posting flow
- `docs/CONTENT.md` - content rules, sources, generation and verification
- `docs/COMPLETION_MATRIX.md` - requirement-by-requirement status
- `docs/COMPETITION_COMPLIANCE.md` - hackathon rules checklist
