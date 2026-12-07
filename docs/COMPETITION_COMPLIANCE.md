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
| New-project rule: newly created, or significantly updated since Nov 11 with an explanation (rules s.4) | Newly created: first commit 2026-12-01 21:34 Cairo. The Devvit code was written for this hackathon; no software was ported. The game reuses research and content from the owner's own project Proverb Court (see "Origin and relationship to Proverb Court" below) |
| Previous Reddit hackathon winners ineligible (rules s.4) | This project has never entered or won a Reddit hackathon |
| Third-party SDK/API/data need license authorization (rules s.4) | Reddit's Devvit SDK (BSD-3-Clause) and 25 other bundled libraries under BSD-3-Clause, MIT and Apache-2.0 (see THIRD_PARTY_NOTICES.md); development tools carry other licenses but are not shipped; no third-party data API is called |
| No financial/preferential support from Reddit or Devpost (rules s.4) | None |
| App listing link: developers.reddit.com/apps/{app-name}, exists after upload | Done: https://developers.reddit.com/apps/proverb-verdict is listed in the Devpost entry. The listing text still describes the earlier weather-only version (disclosed on Devpost); the live listing page was not re-opened on Dec 7 |
| Demo post: test subreddit + a post running the game; sub PUBLIC, or install https://developers.reddit.com/apps/devvit-dev-bot so admins can join; public sub with < 200 members preferred (rules s.4, Overview) | Done: https://www.reddit.com/r/proverb_verdict_dev/comments/1yatbxg/ is listed in the Devpost entry (sub recorded as public, DONE 2026-12-02 in COMPLETION_MATRIX.md). Not re-opened from a fresh session on Dec 7 |
| Free, unrestricted judge access until the Judging Period ends (Dec 16, 6:00 pm PT), not just the deadline (rules s.4 Testing) | The test subreddit, the post and the installed app stay up and installed through Dec 16 |
| Text description of features and functionality for the Devpost form (rules s.4) | Done: the Devpost entry carries a feature and testing description |
| Detailed README.md in the app root describing the game and how to play (rules s.4) | Done: README.md — re-read it against the "detailed, how to play" bar before submitting |
| Materials in English (or with English translation) | Yes; proverb originals appear with English translations |
| IP warranty: all materials owned or licensed, in the project AND the video (rules s.4) | Tracked in docs/ASSET_PROVENANCE.md; must cover every asset class: images, audio, fonts, Inwards 1898 text, press citations. Confirm coverage before submitting |
| Demo video (optional): under 1 minute; footage of the project working on the device it was built for (a real Reddit post, not a local dev server); public on YouTube, Vimeo, Facebook Video or Youku; link in the form (rules s.4) | No demo video link is in the Devpost entry (optional) |
| Do NOT publish: "Please do not submit your app for publishing"; the app can stay private after upload (Overview) | Upload and playtest only. Nobody runs `devvit publish` or `npm run launch` (package.json `launch` runs `devvit publish`; treat it as forbidden) |
| Eligibility: individual above the age of majority; excluded jurisdictions listed (Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, Syria, OFAC-designated); Egypt is not named. Winning requires identity verification + affidavit/tax forms (W-8BEN for non-US) (rules s.3, s.8) | Owner eligibility is Ahmed's own confirmation |
| Judging: Stage 1 pass/fail (reasonably fits the theme, reasonably uses the required APIs/SDKs). Stage 2, four equally weighted criteria: Delightful UX, Polish (close to publishable, Devvit-Rules compliant), Reddity, Daily Content. Ties break by the first criterion (rules s.6) | Addressed by design: courtroom identity, streaks + community verdicts + archive (Reddit-native), daily cadence |
| "Best Ported Daily Game" subcategory ($6,000): "the best daily game that leverages a developer's existing IP or is ported from another platform... you must own the original app/IP... Make sure to note your game is a port when you submit" (Overview). Rules s.8: "A project can only win one (1) prize." | NOT declared. Daily Verdict is not a code port. It reuses research and content from the owner's own earlier project, Proverb Court. The rules do not say whether declaring a port affects Best Daily Game. An inquiry was sent to devvit-support@reddit.com on 2026-12-03. No Ported claim is made anywhere unless Reddit confirms it in writing and the owner approves the edit |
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

## Origin and relationship to Proverb Court

Facts, checked against both repositories on 2026-12-03:

- Proverb Court (https://github.com/ahmedalsharqwi2-gif/proverb-court) is the owner's own open-source web app that tests weather proverbs against historical weather data. Its first commit is 2026-12-01 13:07 Cairo. It was entered in Kiroween 2026.
- Daily Verdict (this repository) has its first commit on 2026-12-01 21:34 Cairo, about eight hours later.
- Reused from Proverb Court: the researched, press-sourced proverb set and source references (see CONTENT.md, section A), the rule that no proverb, translation or origin is invented, and the original concept.
- Written for Reddit: the Devvit app, storage, daily scheduling, votes, streaks and boards, the investigation engine and cases, the campaign, the Book of Wisdom, the tutorial, Hoot, and the audio.
- Not verified: a line-by-line comparison of code between the two repositories has not been done. No code port is claimed.

## Cross-contest reuse review (rule text, read 2026-12-03)

| Contest | Rule text | Reading |
|---|---|---|
| Reddit Game of the Day (redditgameofday2026.devpost.com/rules, s.4) | "Projects must be either newly created by the Entrant or, if the Entrant's Project existed prior to the Hackathon Submission Period, must have significantly updated after the start of the Hackathon Submission Period." Also: all materials must be owned or licensed, and the Submission must be "your original work product" | The rules have no clause about reusing the entrant's own research from another hackathon. Both projects began inside the Reddit submission period (from Nov 11). Question 5 of the support inquiry asks Reddit directly |
| Kiroween 2026 (kiroween.devpost.com/rules) | "Projects must be newly created by the Entrant after the start of the Hackathon Submission Period... must disclose any other pre-existing code or work incorporated into the Project." Submissions must be "solely owned by the Entrant". Multiple Submissions must be "unique and substantially different" from each other | Proverb Court was created inside the Kiroween period (from Oct 30). Daily Verdict is a separate project and reuses research from it, not the reverse. The rules found do not forbid an entrant from reusing their own research in a project entered elsewhere. The "unique and substantially different" rule is written for multiple submissions to the same contest. Open point: Kiroween's "solely owned" wording needs the owner to confirm that nobody else holds rights in Proverb Court. Nothing here is legal advice |

