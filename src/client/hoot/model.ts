/** Pure display logic for the Hoot achievement collection and ending E5.
 *  No DOM and no CSS imports here, so the server test suite can exercise it.
 *  Locked achievements arrive from the server without a name or flavor and are
 *  rendered as placeholders: The Pupil's Name never reaches the client bundle
 *  or the screen before it is earned. */

export type HootAchievementView =
  | { id: string; unlocked: true; name: string; flavor: string }
  | { id: string; unlocked: false };

export const LOCKED_TITLE = 'Secret achievement';
export const LOCKED_TEXT = 'Keep playing to uncover it.';

/** What a collection tile shows. Locked tiles never reveal the real name or flavor. */
export function tileText(a: HootAchievementView): { title: string; text: string } {
  return a.unlocked ? { title: a.name, text: a.flavor } : { title: LOCKED_TITLE, text: LOCKED_TEXT };
}

export function collectionProgress(list: readonly HootAchievementView[]): { unlocked: number; total: number } {
  return { unlocked: list.filter((a) => a.unlocked).length, total: list.length };
}

export type HootEndingE5View = {
  name: string; // "The Unwritten Page"
  text: string;
  variant: string; // hoot_stay | hoot_time | hoot_part
  variantLine: string;
};

/** Art for each E5 variant, from src/client/public/hoot/ only. */
const E5_ART: Record<string, string> = {
  hoot_stay: 'hoot_smile',
  hoot_time: 'hoot_resolute',
  hoot_part: 'hoot_sad',
};
export const e5ArtSrc = (variant: string): string => `hoot/${E5_ART[variant] ?? 'hoot_resolute'}.webp`;
