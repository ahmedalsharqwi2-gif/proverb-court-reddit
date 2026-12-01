# Competition compliance

Sources of truth (all official Devpost pages for this hackathon, fetched live 2026-12-02):
- Rules: https://redditgameofday2026.devpost.com/rules
- Overview: https://redditgameofday2026.devpost.com/
- Resources: https://redditgameofday2026.devpost.com/resources
- NOT yet fetched: the "Devvit Rules" and "Developer Terms" pages the rules point to
  (Polish is scored on Devvit Rules compliance, so those still need a read).
- The rules say they can change at any time and the posted version prevails: recheck once before submitting.

## Rules and status

| Rule | How Daily Verdict complies / status |
|---|---|
| Submission window: Nov 11 12:00 pm PT to Dec 8, 2026, 6:00 pm PT (= Dec 9, 04:00 Cairo). No changes after the deadline (rules s.1, s.5) | Internal target: ready for submission by Dec 7 |
| Build with Devvit (Reddit developer platform) | Yes: `@devvit/web` 0.15.4, Devvit Redis, scheduler, triggers, menu actions |
| Daily game | One new case per UTC day, deterministic rotation; archive for missed days |
| New-project rule: newly created, or significantly updated since Nov 11 with an explanation (rules s.4) | Newly created: first commit 2026-12-01. No earlier app is being ported |
| Previous Reddit hackathon winners ineligible (rules s.4) | This project has never entered or won a Reddit hackathon |
| Third-party SDK/API/data need license authorization (rules s.4) | Only Reddit's Devvit SDK + MIT-licensed libraries; no third-party data APIs |
| No financial/preferential support from Reddit or Devpost (rules s.4) | None |
| App listing link: developers.reddit.com/apps/{app-name}, exists after upload | PENDING: `devvit upload` + playtest, then app link |
| Demo post: test subreddit + a post running the game; sub PUBLIC, or install https://developers.reddit.com/apps/devvit-dev-bot so admins can join; public sub with < 200 members preferred (rules s.4, Overview) | PENDING: sub exists (r/proverb_verdict_dev); make it public or add devvit-dev-bot before submitting |
| Free, unrestricted judge access until the Judging Period ends (Dec 16, 6:00 pm PT), not just the deadline (rules s.4 Testing) | The test subreddit, the post and the installed app stay up and installed through Dec 16 |
| Text description of features and functionality for the Devpost form (rules s.4) | PENDING: to be drafted for the form (separate from the README) |
| Detailed README.md in the app root describing the game and how to play (rules s.4) | Done: README.md — re-read it against the "detailed, how to play" bar before submitting |
| Materials in English (or with English translation) | Yes; proverb originals appear with English translations |
| IP warranty: all materials owned or licensed, in the project AND the video (rules s.4) | Tracked in docs/ASSET_PROVENANCE.md; must cover every asset class: images, audio, fonts, Inwards 1898 text, press citations. Confirm coverage before submitting |
| Demo video (optional): under 1 minute; footage of the project working on the device it was built for (a real Reddit post, not a local dev server); public on YouTube, Vimeo, Facebook Video or Youku; link in the form (rules s.4) | PENDING: owner decision after playtest |
| Do NOT publish: "Please do not submit your app for publishing"; the app can stay private after upload (Overview) | Upload and playtest only. Nobody runs `devvit publish` or `npm run launch` (package.json `launch` runs `devvit publish`; treat it as forbidden) |
| Eligibility: individual above the age of majority; excluded jurisdictions listed (Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, Syria, OFAC-designated); Egypt is not named. Winning requires identity verification + affidavit/tax forms (W-8BEN for non-US) (rules s.3, s.8) | Owner eligibility is Ahmed's own confirmation |
| Judging: Stage 1 pass/fail (reasonably fits the theme, reasonably uses the required APIs/SDKs). Stage 2, four equally weighted criteria: Delightful UX, Polish (close to publishable, Devvit-Rules compliant), Reddity, Daily Content. Ties break by the first criterion (rules s.6) | Addressed by design: courtroom identity, streaks + community verdicts + archive (Reddit-native), daily cadence |
| "Best Ported Daily Game" subcategory ($6,000): "the best daily game that leverages a developer's existing IP or is ported from another platform... you must own the original app/IP" (Overview) | NOT claimed: Daily Verdict is newly created for this hackathon (first commit 2026-12-01), not a port and not built on existing IP |
| Optional extras: public repo URL; developer-feedback survey for the Feedback Award (same Dec 8 6:00 pm PT deadline) | Repo is public on GitHub (link available); survey is the owner's call |
| Submission + legal attestations (rules as contract, arbitration, publicity license, release/indemnity, license to Reddit: rules s.4, s.7, s.9, s.10, s.13) | Owner action only (Ahmed, via his own Devpost account). Agents prepare materials but never submit or accept terms |

## Accounts and cost

- Everything runs on free tiers: Reddit/Devvit hosting, GitHub public repo.
- Nothing in this project costs money; if any step ever would, work stops and
  the owner is asked first.
- Devvit/Reddit sign-in uses the owner's account with his approval; the Devpost
  submission is his own action.

## Open items before submission

1. Read the Devvit Rules and Developer Terms pages (linked from the rules; not yet fetched).
2. Make the demo subreddit public or install devvit-dev-bot.
3. Keep the demo subreddit, post and installed app alive through Dec 16.
4. Draft the Devpost text description; re-read the README against "detailed, how to play".
5. Confirm ASSET_PROVENANCE.md covers every asset class including anything used in the video.
6. Recheck the live rules page once more before the owner submits.
