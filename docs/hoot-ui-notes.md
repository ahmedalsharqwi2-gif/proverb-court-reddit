# Achievements, Book of Wisdom and wisdom lens: what changed

## Achievements
- Secret achievements (`src/client/hoot/`): own dark panel, locked tiles dark with a dashed border and the word "Locked", unlocked tiles parchment with "Unlocked" (state is never colour or icon alone). List semantics (`ul`/`li`), a progressbar showing only "N of 6 uncovered" and "N still hidden". No per-tile progress, so hidden requirements are not exposed. Locked ids stay opaque (`locked-N`).
- Unlock animation: `update()` flips only tiles that went locked to unlocked (gold glow, mark pop, "New: Unlocked" label, live-region announcement naming it). Reduced motion gets a static gold ring and the same words. Toast: 5 s, focusable, Enter/Space/Escape dismiss.
- Profile achievements (hub card): removed `opacity: .55` (unreadable on parchment). Earned/Locked chips, "N of 5 earned", and progress only for countable goals (First Case, Clean Sheet, Regular). Those requirements are already public in the description.
- Persistence: server store round trip and idempotence covered by tests (`src/shared/hoot-ui.test.ts`). The collection is refetched from `/api/campaign/hoot/achievements` every time it opens.
- Unlock conditions unchanged. Audit for "rewards only repeated clicking": none found. Hoot secrets need story choices, finale results or unskipped hint lines (14 distinct ids, each counted once); profile ones need verdict quality, score or three separate days.

## Book of Wisdom
- Per-chapter progress bar and "N of M recovered", visible state word on every row (Recovered / Missing), recovered rows show the sourced translation, a "Recovered" seal on the page, mastery explained in words (matches `masteryFor` rules). Contrast fixes on the header, missing rows, notes and chapter labels. Missing pages still carry no text.

## Wisdom lens
- Two steps. Button opens "what kind of trick to watch for" (existing `lens.text`); "Show me how to use it" adds `lens.step`: "Proverb meaning: ... Reasoning step: ...". Six campaign cases (2, 3, 4, 5, 7, 8; cases 1 and 6 have no lens) got a `step` written only from each case's own sourced proverb note and lens text. `validateCase` rejects a step that names a character. The card says a proverb is a way to think, not proof. No origins or translations were added.
