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

/** Everything a collection tile needs, decided here so it is testable without a DOM.
 *  Locked tiles say only that a secret exists. They never carry a requirement, a hint, a progress count
 *  or a real id, so hidden requirements cannot be read off the screen (or the accessibility tree) early. */
export type TileModel = {
  state: 'locked' | 'unlocked';
  title: string;
  text: string;
  /** Visible words, so state never relies on colour or an icon alone. */
  badge: 'Locked' | 'Unlocked';
  mark: string;
  aria: string;
};
export function tileModel(a: HootAchievementView, index: number, total: number): TileModel {
  const t = tileText(a);
  const pos = `${index + 1} of ${total}`;
  return a.unlocked
    ? { state: 'unlocked', title: t.title, text: t.text, badge: 'Unlocked', mark: '\u2726', aria: `Unlocked, ${pos}: ${t.title}. ${t.text}` }
    : { state: 'locked', title: t.title, text: t.text, badge: 'Locked', mark: '?', aria: `Locked, ${pos}: a secret achievement. ${t.text}` };
}

/** Positions that went from locked to unlocked between two renders (by position, since locked ids are opaque). */
export function newlyUnlocked(prev: readonly HootAchievementView[], next: readonly HootAchievementView[]): number[] {
  const out: number[] = [];
  next.forEach((n, i) => { if (n.unlocked && prev[i] && !prev[i]!.unlocked) out.push(i); });
  return out;
}

export function collectionSummary(list: readonly HootAchievementView[]): { text: string; hidden: string; percent: number } {
  const { unlocked, total } = collectionProgress(list);
  const left = total - unlocked;
  return {
    text: `${unlocked} of ${total} uncovered`,
    hidden: left === 0 ? 'Every secret is uncovered.' : `${left} still hidden`,
    percent: total ? Math.round((unlocked / total) * 100) : 0,
  };
}
