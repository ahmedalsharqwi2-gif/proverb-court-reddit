/** Pure data and rules for Hoot's motion. No DOM here, so it is unit-testable.
 *  Rules: poses are the existing art in art/hoot/. Reactions are deliberately neutral:
 *  they never depend on whether a mark or an evidence item is "right", so they cannot leak the answer or the twist. */
export type HootMood = 'idle' | 'thinking' | 'concern' | 'surprise' | 'celebration' | 'regret';
export type HootReaction = 'star' | 'thorne' | 'evidence' | 'wing' | 'tilt' | HootFeeling;
/** Narrative feelings played as short one-shot reactions through hootReact(sprite, feeling). */
export type HootFeeling = 'concern' | 'hesitation' | 'regret' | 'relief' | 'pride';
export const FEELINGS: HootFeeling[] = ['concern', 'hesitation', 'regret', 'relief', 'pride'];
export const isFeeling = (m: string): m is HootFeeling => (FEELINGS as string[]).includes(m);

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
  // Narrative feelings. Poses are existing art only; the ending-only regretful pose is never used here.
  concern: { cls: 'hr-concern', pose: 'hoot-examine', ms: 1300 },     // slow lean in, brows-down pose
  hesitation: { cls: 'hr-hesitate', pose: 'hoot-thinking', ms: 1400 }, // small back-and-forth sway, a pause
  regret: { cls: 'hr-regret', pose: 'hoot-reading', ms: 1500 },        // slow sink, then back up
  relief: { cls: 'hr-relief', pose: 'hoot-welcome', ms: 1300 },        // settle and exhale
  pride: { cls: 'hr-pride', pose: 'hoot-hero', ms: 1300 },             // chest up, small rise
};

/** Cooldowns (ms). A feeling cannot replay within COOLDOWN_SAME_MS; any feeling waits COOLDOWN_ANY_MS after another.
 *  Stops Hoot from twitching when a scene fires several triggers at once. Pure so it is testable. */
export const COOLDOWN_SAME_MS = 6000;
export const COOLDOWN_ANY_MS = 2500;
export type FeelingClock = { lastAny: number; last: Partial<Record<HootFeeling, number>> };
export const newFeelingClock = (): FeelingClock => ({ lastAny: -Infinity, last: {} });
/** True (and records the play) when the feeling may play now; false when it is cooling down. */
export function feelingAllowed(c: FeelingClock, f: HootFeeling, now: number): boolean {
  if (now - c.lastAny < COOLDOWN_ANY_MS) return false;
  if (now - (c.last[f] ?? -Infinity) < COOLDOWN_SAME_MS) return false;
  c.lastAny = now; c.last[f] = now;
  return true;
}

export const poseSrc = (pose: string): string => `art/hoot/${pose}.webp`.replace('art/hoot/hoot/', 'hoot/');

/** Next idle gap before a blink / head tilt / wing gesture, in ms. rnd in [0,1). */
export const blinkDelay = (rnd: number): number => 2600 + Math.floor(rnd * 3400);
export const idleGestureDelay = (rnd: number): number => 7000 + Math.floor(rnd * 8000);
export const pickIdleGesture = (rnd: number): HootReaction => (rnd < 0.6 ? 'tilt' : 'wing');
