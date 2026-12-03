/** First-time "how to play" for the daily case. Pure data so it can be unit tested.
 *  Plain words only. The practice items are generic weather facts, NOT proverbs and NOT today's case,
 *  so nothing in the tour can reveal or affect a real answer. */
export type TourStep = {
  title: string; body: string; pose: string; button: string;
  /** info: read and continue. flip: flip the practice clue. pick: pick a practice answer. */
  kind: 'info' | 'flip' | 'pick';
};

export const TOUR_KEY = 'dv-tour-v1';
/** Completion is stored per player (username) so two players on one device never share it. */
export const tourKeyFor = (user: string | null | undefined): string =>
  user && user.trim() ? `${TOUR_KEY}:${user.trim().toLowerCase()}` : TOUR_KEY;

export const PRACTICE = {
  clueTitle: 'Practice clue',
  clueText: 'The street is covered in puddles and people carry umbrellas.',
  question: 'Practice question: what was the weather?',
  options: [
    { id: 'p-rain', text: 'It rained.', right: true },
    { id: 'p-sun', text: 'It was dry and sunny.', right: false },
  ],
  right: 'Yes. The clue points to rain. In a real case, you do the same with the saying.',
  wrong: 'Not quite. Puddles and umbrellas point to rain. Try the other one.',
};

export const TOUR_STEPS: TourStep[] = [
  { title: 'Your job', body: 'Read the case, flip the evidence, then pick the old saying whose meaning fits the point, not the words the clues repeat.', pose: 'hoot-welcome', button: 'Next', kind: 'info' },
  { title: 'Try flipping a clue', body: 'Evidence cards hide a clue. Tap the practice card to flip it.', pose: 'hoot-examine', button: 'Next', kind: 'flip' },
  { title: 'Now pick an answer', body: 'Pick the answer the clue supports. This is practice only and never counts for your score.', pose: 'hoot-hero', button: 'Start playing', kind: 'pick' },
];
