# Hoot feelings: which moment triggers which

Call `hootReact(sprite, feeling)`. It returns `false` when the cooldown blocks it (same feeling: 6 s, any feeling: 2.5 s), so callers never need their own throttle. Under reduced motion the pose still swaps but nothing moves. Feelings use existing art only (never `hoot/hoot_regretful`, which stays ending-only).

Rule: a feeling reacts to a narrative moment the player already sees on screen. It is never chosen from hidden state, never from whether a mark or clue is correct, and never before the finale hints at Thorne's role.

| Feeling | Trigger (visible moment) | Pose | Do not use for |
|---|---|---|---|
| concern | A case opens on a stakes line (a loss, a warning, a rival's move); the player fails a puzzle twice in a row; budget of questions drops to its last one | hoot-examine | Marking a clue, opening Thorne evidence |
| hesitation | Verdict screen opens; player taps "Cite reasons" after changing a verdict; before the confrontation choice | hoot-thinking | Anything that depends on which answer is right |
| regret | An incorrect verdict lands; a wrong reasons set is submitted; a confession or outro beat where Hoot's own words say he was wrong or stayed silent | hoot-reading | Early cases before the story gives cause. Never as a hint |
| relief | A correct verdict lands after an earlier wrong one; a puzzle solves after a hint; a seal mark is gained after a hard case | hoot-welcome | A first-try success (use pride) |
| pride | First-try correct verdict; case solved without hints; an achievement toast appears; a Book page is recovered | hoot-hero | Failing or revising a verdict |

Notes for the integrator: wire at most one call per screen event; the cooldown covers accidents. Verdict-time calls must fire after the verdict is revealed by the server, never while the player is still choosing, so the reaction cannot leak the answer.
