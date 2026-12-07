# Daily Verdict: The Secrets of the Old City

A daily Reddit detective game with a judge owl called Hoot. Every day a new fictional case lands on the bench. Each case hides one real proverb from somewhere in the world. You question witnesses, inspect objects, pin what you find to a deduction board, and give a verdict. Then the court record shows the proverb, its sources and how your reasoning scored.

Built for the **Reddit Game of the Day Hackathon** (Devvit Web). Free and open source (MIT). Entry category: daily game.

## Try it

- Demo post (public test subreddit): https://www.reddit.com/r/proverb_verdict_dev/comments/1yatbxg/
- App listing: https://developers.reddit.com/apps/proverb-verdict
- Open the post and tap to play. First time, Hoot gives a short tour. No sign-up and nothing to pay.

## Against the four judging criteria

- **Delightful UX**: illustrated Old City map, hands-on puzzles (scales, harbor timeline, torn documents, cipher, inn floor plan, seal marks), Hoot hints, mobile first.
- **Polish**: 280 unit tests run (279 pass, 1 skipped, 0 fail; last run Dec 7); 119 of 119 investigation and campaign cases pass solvability and answer-leak checks; hidden puzzle keys never reach the client.
- **Reddity**: one shared case per day in a Reddit post, community vote, weekly board, share card, async duels.
- **Daily Content**: 30 weather-lore daily cases, 111 investigation cases, an 8-case campaign, 56 sourced proverb pages.

## How to play

1. **Open today's case** from the post. A new case opens every day at 00:00 UTC. The first time, Hoot gives a short tour.
2. **Investigate.** *People*: question witnesses (the question budget is limited, so choose). *Evidence*: inspect objects. Everything you find goes into your notebook.
3. **Think on the Board tab.** Pin clues to the desk, connect statements to the objects that back or break them, mark two things that clash, lay clues on timelines, and form ideas about who did it. Ask Hoot for a hint: the first is free, each later one costs 2 points (at most 6).
4. **Give your verdict.** Pick a verdict, the reason that carries it, up to 3 supports and up to 2 clashes.
5. **See the ruling.** The server scores it out of 100: verdict 50, reasoning 30, evidence 20. A right verdict only gets full marks when you cite decisive evidence. Popularity is not proof, so the community vote never changes your score.

In the story campaign, *The Secrets of the Old City*, you travel an illustrated map of districts. Several cases have their own hands-on puzzle (scales, a harbor timeline, documents, an inn floor plan, seal marks, a courtroom confrontation, and a finale reconstruction board). Each puzzle only unlocks from evidence you inspected, and wrong answers cost nothing. The campaign also has a Book of Wisdom that fills with proverb pages as you solve cases. There is also a personal investigation mode (practice, no ranked XP), a one-life survival mode and an async duel.

Answers, scores and progress live on the server, under your Reddit username. The client never sees the solution.

## What is in the game

- Investigation engine: server-checked verdicts, deterministic scoring, solvability and leak checks over every case (`tools/verify/`).
- A weather-lore daily set of 30 cases plus 111 investigation cases and an eight-case campaign (the 111 investigation cases and 8 campaign cases, 119 in all, pass the solvability and leak checks; the 30 weather-lore cases are checked separately). Every proverb is recorded with its sources (`docs/provenance/`). No invented origins or translations; religious-text attributions and real people are excluded.
- Hoot: animated mascot with moods, a hint system, and an on-request wisdom lens that names the kind of trick to watch for without being evidence.
- Mobile first: checked at 360 and 390 px wide.

## What was significantly updated between Nov 11 and Dec 8

The commit history (`git log`) is the record; the repo's first commit is the weather-lore daily game. Major additions since then:

- **Investigation engine** with witnesses, evidence, notebook, deduction scoring, ranks, XP, stamps, weekly board.
- **111 investigation cases** with provenance, plus a procedural generator for personal mode.
- **Season One campaign**: Old City map, eight campaign cases, Book of Wisdom, endings, Hoot story arc with a choice.
- **Case puzzles** for the campaign cases, server-authoritative and gated by inspected evidence.
- **Deduction board** and fairer scoring with hints.
- **Art and motion**: painted map and district scenes, witness portraits, evidence props, Hoot animation.
- **Modes**: personal investigation with story layer, survival, async duel, share card.
- **Mobile polish** from an audit (tap targets, text size, scrolling puzzle overlays).

Status of each requirement, with evidence, is in `docs/COMPLETION_MATRIX.md`. Rules check: `docs/COMPETITION_COMPLIANCE.md`.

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

## Verification (Dec 2, 2026; unit test count re-run Dec 7)

On Dec 2, 275 of 275 unit tests passed. A re-run on Dec 7 at the current head ran 280 tests: 279 pass, 1 skipped, 0 fail.
Also: `tsc --build` and `vite build` are clean; scoring golden 21/21; solvability and leak checks 119/119 cases; hidden puzzle keys are absent from the client bundle. Raw output is in `docs/proofs/output/`. The Book of Wisdom holds 56 sourced proverb pages.

## Known limit: reason options are style-guessable

A blind test (30 cases, ids hidden, shuffled) was read correctly 28/30 (93%) on style alone; chance is 25%. That blind test ran on an attempted rewrite that was reverted, not on the shipped text. On the shipped text only our own models were run: 63.5% (hand cues) and 97.5% (naive Bayes). No human has been tested on the shipped text. A later rewrite of the wrong options is on the branch `reason-rewrite-unverified`; it is not deployed, and its models score about 60% and 94.1%, with no fresh human reader. Details in `docs/CASE_QUALITY_LOG.md`. We make no claim that the reason options are balanced.

## Docs

- `docs/ARCHITECTURE.md` - app structure, data model, rotation and posting flow
- `docs/CONTENT.md` - content rules, sources, generation and verification
- `docs/COMPLETION_MATRIX.md` - requirement-by-requirement status
- `docs/COMPETITION_COMPLIANCE.md` - hackathon rules checklist
