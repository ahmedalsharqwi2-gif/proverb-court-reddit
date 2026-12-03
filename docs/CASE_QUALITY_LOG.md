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

## Reason-option style fairness (feature/v0.1.5-ux, 2026-12-03) - measured, target NOT met
Measured locally with tools/verify/style.ts and tools/verify/style_nb.py (chance = 25%). Main branch e4834306 vs this branch:
- style.ts hand-cue guess rate: 78.8% -> 58.9% (119 cases).
- Leave-one-case-out naive-Bayes word model: 100% -> 95.8% at head 546adf5 (118 cases); it was 91.5% at an earlier commit. Target of 25-40% was not reached.
- An independent reviewer's blind read (option ids visible, correct option listed first in the export) guessed 118/118. That test had position and id tells, so it is a floor, not a rate.
These numbers do not show that reason options are balanced. A human blind test with ids hidden and order shuffled is pending. Do not describe the reason text as fair, balanced or unguessable.
