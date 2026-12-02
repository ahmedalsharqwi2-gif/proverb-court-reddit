/** Wisdom lens display logic. Pure (no DOM) so it is unit-tested.
 *  Stages: 0 closed, 1 the kind of trick to watch for, 2 plus how to apply the proverb's meaning to a reasoning step.
 *  A lens is a way to think. It is never evidence and never scored; the card says so. */
export type LensData = { kind: string; text: string; step?: string };
export type LensStage = 0 | 1 | 2;
export type LensView = {
  toggleLabel: string;
  expanded: boolean;
  card: null | { heading: string; text: string; step: string | null; stepHeading: string; note: string };
  /** Second button: reveals the step. null when closed, already shown, or the case has no step. */
  moreLabel: string | null;
};
export const LENS_NOTE = 'A proverb is a way to think, not proof. It does not change your score or the evidence.';

export function lensView(lens: LensData | undefined, stage: LensStage): LensView | null {
  if (!lens) return null;
  const hasStep = Boolean(lens.step && lens.step.trim());
  return {
    toggleLabel: stage === 0 ? 'Ask Hoot for a wisdom lens' : 'Hide the wisdom lens',
    expanded: stage > 0,
    card: stage === 0 ? null : { heading: `Lens: ${lens.kind}`, text: lens.text, step: stage === 2 && hasStep ? lens.step! : null, stepHeading: 'How to use it on a reasoning step', note: LENS_NOTE },
    moreLabel: stage === 1 && hasStep ? 'Show me how to use it' : null,
  };
}
/** Toggle button: closed opens at stage 1, open closes. Reopening starts again at stage 1. */
export const lensToggle = (stage: LensStage): LensStage => (stage === 0 ? 1 : 0);
export const lensMore = (stage: LensStage): LensStage => (stage === 1 ? 2 : stage);
