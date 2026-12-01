# Architecture

## Layout

```
devvit.json               app manifest: entrypoints, menu items, trigger, scheduler
src/
  shared/                 types + content + rotation, used by server AND client
    types.ts              DailyCase, PublicCase, InitResponse, AnswerResponse, ...
    cases.json            30 generated cases (see docs/CONTENT.md)
    content.ts            CASES / getCase
    rotation.ts           deterministic UTC daily rotation + streak
    rotation.test.ts      unit tests (node:test)
  server/                 Hono app running on Devvit
    index.ts              mounts routes, serves client entrypoints
    core/post.ts          createCasePost (splash post with game entrypoint)
    core/store.ts         Redis access: bindings, votes, streaks, archive
    routes/api.ts         /api/init, /api/answer, /api/archive, /api/reveal
    routes/menu.ts        "Post today's case" moderator menu action
    routes/forms.ts       "Post a specific case" form (bonus/backfill posts)
    routes/scheduler.ts   daily-post job handler (00:05 UTC)
    routes/triggers.ts    onAppInstall: schedules the cron, posts the first case
  client/                 web views (vanilla TS, Vite)
    splash.html/.ts       inline post: pitch + "Enter the courtroom"
    game.html/.ts         expanded view: case, evidence, options, results, archive
    styles.css
tools/
  build_cases.py          content generator + verbatim source verification
```

## Daily flow

1. `onAppInstall` registers the `daily-post` cron (`5 0 * * *`, UTC) and posts
   the first case immediately.
2. The cron (and the manual menu action) resolves today's case with
   `caseForDay(CASES, now)` and calls `createCasePost`, then records
   `daypost:<date>` so the same day is never posted twice.
3. Opening a post calls `/api/init`. The server binds the post to its case
   (`postcase:<postId>`), returns the public case (no answer/explanation), and,
   if the user already answered, their results.
4. `/api/answer` records the verdict under a SET-NX lock so only the first
   answer counts, increments the option tally and (optionally) the reasoning
   tally, marks the user's day for the streak, and returns the full results
   payload (court record, distribution, streak).
5. The archive lists posted past cases (`posted` hash). `/api/reveal` returns
   the court record for an archived case without allowing new votes.

## Data model (Redis)

| Key | Type | Meaning |
|---|---|---|
| `postcase:<postId>` | string (JSON) | post -> { caseId, date, bonus? } |
| `daypost:<date>` | string | date -> postId (post-once guard) |
| `posted` | hash | caseId -> date (archive) |
| `uans:<caseId>` | hash | username -> option id |
| `votes:<caseId>` | hash | option id -> count |
| `reasons:<caseId>` | hash | reasoning -> count |
| `udays:<username>` | hash | date -> 1 (streak days) |
| `lock:<caseId>:<user>` | string | first-answer lock (SET NX) |

## Rotation

Day 0 = 2026-12-01 00:00 UTC. `caseForDay` maps a timestamp to
`cases[dayIndex mod 30]`, so the cycle is monthly and fully deterministic; a
post created at any hour of a UTC day always serves that day's case.

## Security

- The server never ships `answer`, `explanation`, or `sources` before the user
  answers: `toPublic()` strips them; the reveal endpoints only serve cases
  already answered or already archived.
- No user input is persisted except option id, reasoning tag, and username keys.
- No secrets in the repo. No external network calls.
- Client mock mode (`?mock=1/2`) is a local-screenshot path only; it replaces
  `fetch` entirely and never runs against the live API.
