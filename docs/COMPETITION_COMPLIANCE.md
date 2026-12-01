# Competition compliance

Source of truth: https://redditgameofday2026.devpost.com/rules (checked 2026-12-01).

| Rule | How Daily Verdict complies / status |
|---|---|
| Deadline: Dec 8, 2026, 6:00 PM PT (= Dec 9, 04:00 Cairo) | Internal target: ready for submission by Dec 7 |
| Build with Devvit (Reddit developer platform) | Yes: `@devvit/web` 0.15.4, Devvit Redis, scheduler, triggers, menu actions |
| Daily game | One new case per UTC day, deterministic rotation; archive for missed days |
| Submission needs a link to the app on Reddit | PENDING: `devvit upload` + playtest, then app link |
| Public test subreddit with < 200 members | PENDING: to be created for playtest |
| README describing the game | Done: README.md |
| Demo video < 1 minute (optional) | PENDING: decide after playtest |
| Materials in English | Yes; Arabic proverb originals appear with English translations |
| No copyrighted material without rights | Content is public domain (Inwards 1898) or short attributed press citations; code is MIT |
| Eligibility (Egypt OK) | Confirmed on the rules page |
| Judging criteria: Delightful UX, Polish, Reddity, Daily Content | Addressed by design: courtroom identity, streaks + community verdicts + archive (Reddit-native), daily cadence |
| "Best Ported Daily Game" category | NOT claimed: the rules do not define "ported", and Daily Verdict is original |
| Submission + legal attestations | Owner action only (Ahmed, via his own Devpost account). Agents prepare materials but never submit or accept terms |

## Accounts and cost

- Everything runs on free tiers: Reddit/Devvit hosting, GitHub public repo.
- Nothing in this project costs money; if any step ever would, work stops and
  the owner is asked first.
- Devvit/Reddit sign-in uses the owner's account with his approval; the Devpost
  submission is his own action.
