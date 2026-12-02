/** Pure display helpers for the Book of Wisdom (no DOM), so they are unit-tested. */
export type Mastery = 'discovered' | 'understood' | 'applied';
type PageLike = { status: 'missing' | 'recovered'; mastery?: Mastery };

/** What each mastery step means, matching the campaign rules (server/mystery/campaign.ts masteryFor). */
export const MASTERY_HELP: Record<Mastery, string> = {
  discovered: 'You solved the case and recovered the page.',
  understood: 'You gave the right verdict and the right reason.',
  applied: 'You used this wisdom note in a later case and solved it.',
};

export function chapterProgress(pages: readonly PageLike[]): { recovered: number; total: number; label: string; percent: number } {
  const total = pages.length;
  const recovered = pages.filter((p) => p.status === 'recovered').length;
  return { recovered, total, label: `${recovered} of ${total} recovered`, percent: total ? Math.round((recovered / total) * 100) : 0 };
}

/** Words for a list row's state, so recovered vs missing never depends on colour or icon alone. */
export const pageStateLabel = (p: PageLike): string => (p.status === 'recovered' ? 'Recovered' : 'Missing');

/** Accessible name for a list row. Missing rows carry the chapter only (no hidden content). */
export function itemAria(p: PageLike & { title?: string }, chapterName: string, masteryLabel?: string): string {
  return p.status === 'recovered'
    ? `${p.title ?? 'Page'}, recovered${masteryLabel ? `, ${masteryLabel}` : ''}`
    : `Missing page in ${chapterName}`;
}
