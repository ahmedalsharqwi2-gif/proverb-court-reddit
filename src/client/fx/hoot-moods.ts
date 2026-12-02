/** Pure data and rules for Hoot's motion. No DOM here, so it is unit-testable.
 *  Rules: poses are the existing art in art/hoot/. Reactions are deliberately neutral:
 *  they never depend on whether a mark or an evidence item is "right", so they cannot leak the answer or the twist. */
export type HootMood = 'idle' | 'thinking' | 'concern' | 'surprise' | 'celebration' | 'regret';
export type HootReaction = 'star' | 'thorne' | 'evidence' | 'wing' | 'tilt';

export const MOOD_POSES: Record<Exclude<HootMood, 'idle'>, string> = {
  thinking: 'hoot-thinking',
  concern: 'hoot-examine',
  surprise: 'hoot-idea',
  celebration: 'hoot-celebrate',
  regret: 'hoot-reading',
};
/** Ending-only art (confession/ending scenes). Never used by default, so a mood swap cannot hint at the twist. */
export const REGRET_ENDING_POSE = 'hoot/hoot_regretful';
export const MOODS: HootMood[] = ['idle', 'thinking', 'concern', 'surprise', 'celebration', 'regret'];

/** CSS class that carries the motion of each mood. */
export const MOOD_CLASS: Record<HootMood, string> = {
  idle: 'hm-idle', thinking: 'hm-thinking', concern: 'hm-concern', surprise: 'hm-surprise', celebration: 'hm-celebration', regret: 'hm-regret',
};
export const isMood = (m: string): m is HootMood => (MOODS as string[]).includes(m);

/** Reaction -> { css class, optional brief pose, ms }. Same reaction, same look, every time. */
export const REACTIONS: Record<HootReaction, { cls: string; pose?: string; ms: number }> = {
  star: { cls: 'hr-nod', ms: 520 },                       // a small nod: "noted". Same for any star.
  thorne: { cls: 'hr-lean', pose: 'hoot-examine', ms: 900 }, // a closer look. Same for any Thorne item.
  evidence: { cls: 'hr-perk', ms: 600 },
  wing: { cls: 'hr-wing', pose: 'hoot-hint', ms: 1100 },
  tilt: { cls: 'hr-tilt', ms: 1400 },
};

export const poseSrc = (pose: string): string => `art/hoot/${pose}.webp`.replace('art/hoot/hoot/', 'hoot/');

/** Next idle gap before a blink / head tilt / wing gesture, in ms. rnd in [0,1). */
export const blinkDelay = (rnd: number): number => 2600 + Math.floor(rnd * 3400);
export const idleGestureDelay = (rnd: number): number => 7000 + Math.floor(rnd * 8000);
export const pickIdleGesture = (rnd: number): HootReaction => (rnd < 0.6 ? 'tilt' : 'wing');
