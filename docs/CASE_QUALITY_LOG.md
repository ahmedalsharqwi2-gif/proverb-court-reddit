# Unified Case Quality Log — 149 cases

Generated 2026-12-03 from shipped data at HEAD (feature/v0.1.5-ux). Scope: 30 daily + 111 investigations + 8 season = 149 playable cases. Companion CSV: /downloads/audit-diffs/case-quality-log-149.csv

## Criteria mapping (Ahmed, 2026-12-03)

| His criterion | Automated check in this log |
|---|---|
| Single logical answer | daily: exactly one answer id among 4 options; mystery: solution.verdictId + reasonId exist in the case |
| Decoy strength | daily: answer-vs-decoy theme-overlap and length-parity metrics; mystery: solution-vs-decoy verdict length parity |
| No wording leaks | daily: ONLY-ANSWER-ON-THEME, ANSWER-LONGEST/SHORTEST, ONLY-ANSWER-ARABIC flags |
| No cultural-knowledge dependency | daily: manual review flags (case-003, case-025) |
| Explanation quality | explanation length recorded for every case (chars) |
| Deducible from evidence | mystery: every decisive/contradiction reference resolves to a real evidence or question id; daily: evidence-decides flags above |
| Player-results preservation | all case/option/answer ids, order and meaning unchanged by every v0.1.5-ux edit (decoy swaps are verbatim sourced proverbs) |

## Results

- Daily: 30 cases, 25 clean, 5 flagged.
- Investigations: 111 cases, all structural checks pass (single solution, refs resolve, fiction disclaimer, question pool >= budget, no verdict-length tell).
- Season: 8 cases, all structural checks pass.

## Flagged daily cases

| case | flags | status |
|---|---|---|
| case-003 | ONLY-ANSWER-ON-THEME | structurally fixed in tranche 1 (3 Egyptian options, evidence decides); keyword metric still trips — accepted residual |
| case-006 | ANSWER-LONGEST | verbatim sourced answer is longest — inherent to sourcing, flagged to Sanad |
| case-018 | ANSWER-SHORTEST | verbatim sourced answer is shortest — inherent to sourcing, flagged to Sanad |
| case-020 | ANSWER-SHORTEST | verbatim sourced answer is shortest — inherent to sourcing, flagged to Sanad |
| case-025 | ONLY-ANSWER-ON-THEME | FROZEN until after trailer filming per Ahmed; structurally fair (deducible without German knowledge, verified) |

## Known limits of this log

- Keyword/theme metrics are proxies; deep fairness review (are decoys convincing to a human) continues via Sanad re-audit and the 5-10 real playtesters per Ahmed's plan.
- Leak-test suite (275/275) runs separately; this log is per-case data, not the test suite.

## Reason-option guessability (2026-12-03) - measured, NOT balanced
Decision (Ahmed, 21:47): shipped reason text is the original wording (commit 7890ae0 state, which includes the 4-case leak fix). A same-day rewrite attempt (commits 40ab16b..546adf5 on this branch's history) was reverted because it did not make options unguessable.
Measured locally at the shipped text (chance = 25%):
- tools/verify/style.ts hand-cue model: 63.5% expected win rate over 119 cases (the attempted rewrite got 58.9%; main before it 78.8%).
- Leave-one-case-out naive-Bayes word model: 97.5% over 118 cases.
- Blind human test (reader Sanad, 30 cases, seed 20261203, ids hidden, options shuffled, run on the attempted rewrite text, not the shipped text): 28/30 = 93.3%. Misses: blind cases 5 and 11. Reader's cues: the correct option stacks 2-3 concrete checkable items; wrong options argue from role or motive; hedging reads as a wrong option.
Conclusion: a reader can usually pick the right reason from style alone. Do not describe the reason text as fair, balanced, neutral or unguessable. The verdict and evidence steps still require the case clues; only the reason step is style-guessable. Planned follow-up: rewrite wrong options to carry equal concrete detail, then retest with a fresh reader.

## Reason rewrite pass (2026-12-07) - UNVERIFIED by a fresh reader
Wrong reason options in about 110 mystery cases (src/server/mystery/cases) were rewritten to cite concrete items from each case's own evidence, at roughly the original length so reasons-balance.test.ts still holds. Cases 051-070 also had their correct reasons reworded. Season cases (campaign/) and mystery-117/122 were not touched; their wrong options already carry checkable detail and similar length.
Measured locally after the pass:
- tools/verify/style.ts hand-cue model: about 60% (was 63.5%).
- Leave-one-case-out naive-Bayes word model: 94.1% (was 97.5%). Still far above chance (25%).
- Unit suite: 279 pass, 0 fail, 1 skipped.
No fresh blind human reader has seen this text. The reasons are still style-guessable by the local models. Do not call them fair, balanced or unguessable until a fresh reader scores them.
