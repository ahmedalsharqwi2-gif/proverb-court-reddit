# Player Feedback and Improvements

Community-driven improvement log for Daily Verdict (Ahmed's fields, 2026-12-03): original note, date + link, problem revealed, fix implemented, proving test, player re-test status. Positive and negative notes recorded with equal weight. No player names or quotes are used in marketing material without permission; this file is the evidence record. An honest summary of this process may be used in the hackathon submission.

Feedback source post: https://www.reddit.com/r/Devvit/comments/1ybbiws/ (r/Devvit feedback thread)

## F1 — drmabry (2026-12-03, ~00:00 Cairo) | thread: https://www.reddit.com/r/Devvit/comments/1ybbiws/feedback_wanted_daily_verdict_a_devvit_web/19tjaeykxqwe9/

- Original note: no tutorial; did not understand how to start playing. (Comment permalink in heading.)
- Problem revealed: onboarding did not explain the 5 stages or the player's job.
- Fix implemented: 3-step tour rewritten + "Your job" intro with Skip + explicit task line on the case screen (commit faf9aa6, deployed 0.1.17+).
- Proving test: 28-screenshot full playthrough set (tour steps 1-3 with new copy), 275/275 tests.
- Player re-test status: pending — re-contact draft with Ahmed for wording approval (2026-12-03).

## F2 — arkeidolon (2026-12-03, ~02:00 Cairo) | thread: https://www.reddit.com/r/Devvit/comments/1ybbiws/feedback_wanted_daily_verdict_a_devvit_web/19tjfdsipcrk0/

- Original note: "has potential"; criticized the gavel animation and answer choices that leaked the correct answer. (Comment permalink in heading.)
- Problem revealed: (a) gavel looked wrong; (b) decoys were structurally detectable (only-answer-on-theme in 9 of 30 daily cases, answer-length outliers).
- Fix implemented: gavel redrawn (commit 9961178, 0.1.17/0.1.18); daily decoy rebalance tranche 1 — 15 verbatim sourced-proverb swaps across 12 cases (ce0c63f, 0.1.19), independent re-audit fixes (40c3a2d, 0.1.20; 5b93250, 0.1.21). All decoys are verbatim sourced proverbs; no invented content.
- Proving test: 275/275 tests at every commit; keyword-leak metric 9 -> 2 cases (003 accepted residual, 025 frozen for trailer filming); length outliers 0; independent Sanad audit: tranche-1 closes clean (2026-12-03).
- Player re-test status: pending — re-contact draft with Ahmed for wording approval.

## F3 — u/Acrobatic_Quiet_4833 (2026-12-03, ~09:30 Cairo) | thread: https://www.reddit.com/r/Devvit/comments/1ybbiws/feedback_wanted_daily_verdict_a_devvit_web/19tjzy0c9zt6q/

- Original note (positive + suggestion): numbered 1-5 tracker, "Your job" intro with Skip, tactile card flips, consistent art all praised; case text is dense on a phone-sized view — a bold key line in each clue would help skimming. (Comment permalink in heading.)
- Problem revealed: mobile readability of clue text.
- Fix implemented: bold key sentence per evidence card with answer-word carve-out guard, short paragraphs, line-height and font tuning (commit 12c8b62, deployed 0.1.22).
- Proving test: width tests at 320/360/390/430px (no horizontal scroll, no overlap, screenshots in /downloads/readability-widths/); full fairness suite re-run 275/275 after text-rendering change.
- Player re-test status: Ahmed's verbatim reply posted and persistence-verified after reload (2026-12-03 ~14:25): https://www.reddit.com/r/Devvit/comments/1ybbiws/comment/19tkcmxyfq2rm/ — player re-test pending.
- REVIEW CYCLE (2026-12-03 11:10): Ahmed rejected the first readability build (0.1.22) after catching evidence-card text clipping in the 320px screenshot that the 275 automated tests missed. P0 fix (commit pending): adaptive card heights measured from content (no fixed-height clipping, no overflow scroll/hidden), vertical card stacking at <=360px, clause-level bolding for single-sentence clues (Regular body / Bold key line only), painted-sprite Judge Hoot on all screens (approved identity), home-screen spacing. Visual regression harness tools/visual-regression.mjs: 7 viewports (320/360/375/390/430/768/1280) x checks for the 8 failure classes (clipping, vertical/horizontal overflow, overlap, hidden content, card heights, content loss after flip, font-scaling layout) — ALL CLEAN; shortest (case-020, 30 chars) and longest (case-008, 109 chars) daily clues clean at 320/390.

## Open items

- 5-10 new playtesters: recruitment post live with Feedback Request flair (2026-12-03 ~14:10): https://www.reddit.com/r/Devvit/comments/1ybsybh/looking_for_honest_playtesters_for_a_redditnative/ — r/playtesters skipped (its rules page renders empty). Non-moderator visibility of game posts confirmed logged-out the same day (demo post t3_1yatbxg fully visible, 68+ views).
- Re-test of return-next-day intent and FULL case completion (not only first steps) for every tester.
- 0.1.25 follow-up (2026-12-03): bold-tuning fairness pass (11 clues suppressed where every bold span mirrored the answer, commit 9a7eff1) + leak-carve fix so the guard fires without server answer data (was a silent no-op pre-verdict) — response to the same F2/F3 fairness-readability theme. SFX in-Reddit investigated the same day: NOT a bug — full audio path proven live via storage-based counters on a temporary debug build (unlock/play/ctxMade/played all fired), earlier "silence" was an instrumentation artifact (app runs in a separate JS realm from page-level probes).

## Evening retest pass (2026-12-03, ~19:00 Cairo) — Ahmed's 9-item directive, items 1-5

Ordered by Ahmed 2026-12-03 18:48 Cairo. All checks run on the current build (0.1.25 code, HEAD 7890ae0), local mock harness at real mobile width (375px), plus fresh unit/verifier runs.

1. Every visible player note vs current build: thread re-read via Reddit JSON (3 external notes total: F1, F2, F3 — no unhandled note). All fix commits confirmed ancestors of HEAD: faf9aa6, 9961178, ce0c63f, 40c3a2d, 5b93250, 12c8b62, 9a7eff1. 275/275 tests re-run.
2. Gavel visual: paused-state harness (62/30/8/0 degrees) — at rest the head bottom (y=150) meets the sounding block top (y=150) exactly, no float, no sink. Real in-app verdict slam at 375px recorded frame-by-frame: head lands on the block mid-animation. Screenshots: /downloads/gavel-test/states.png, /downloads/mobile-stages/slam-tile.png.
3. Options wording / answer reveals: found + fixed a same-day regression. tools/verify/leaks.ts was failing exit 1 on mystery-046/050/108/111 — the morning fairness+voice passes (2926d20, 8f9cc7b) made correct-reason option openings mirror solution contradiction/missed text. Reworded the 4 public option openings (ids, order, meaning unchanged). After fix: leaks 119/119 exit 0; solvability, campaign-repo, campaign-real, scoring-golden, hoot-consistency all exit 0; 275/275 tests. Commit 7890ae0 (pushed).
4. Highlighting: visual check on case-025 at 375px — bold marks observation spans; answer-mirroring words ("planning for Easter") stay unbolded. Carve-out visibly working. Screenshot /downloads/mobile-stages/14-card2.png.
5. All stages at 375px: full daily journey screenshotted end-to-end — case-file intro, 3-step interactive tour (gated Next until the practice flip), case screen, evidence flips, pick (4 sourced weather-lore options, no theme-isolation tell), reason, bench, verdict slam, SPOT ON result with Why + source and "Traditional lore, not a seasonal forecast" framing. No clipping, no overlap. Screenshots /downloads/mobile-stages/01-18. Combined with the 8/8 minigame smoke at 375px earlier the same day.

Player re-test invitations: drafts under review (item 6); nothing posted without approval.
