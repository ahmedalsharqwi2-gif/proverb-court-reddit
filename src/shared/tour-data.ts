/** First-time "how to play" for the daily case. Pure data so it can be unit tested.
 *  Plain words only, no outside knowledge assumed. Three steps, skippable, replayable. */
export type TourStep = { title: string; body: string; pose: string; button: string };

export const TOUR_KEY = 'dv-tour-v1';

export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Your job',
    body: 'Each case is a small puzzle about a weather proverb. Find the saying that fits the clues.',
    pose: 'hoot-welcome',
    button: 'Next',
  },
  {
    title: 'Flip the clues',
    body: 'Read the case, then tap each evidence card to flip it. Use what the cards say to decide.',
    pose: 'hoot-examine',
    button: 'Next',
  },
  {
    title: 'Deliver your verdict',
    body: 'Pick one of the four sayings and say how you reasoned. The court scores it and shows the record.',
    pose: 'hoot-hero',
    button: 'Got it',
  },
];

