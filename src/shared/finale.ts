/** Finale revelation script: turns a solved case's reveal text into an ordered list of beats.
 *  Pure and deterministic. It only rearranges text the server already sent. */
export type FinaleInput = {
  explanation: string;
  genuineContradictions: string[];
  truth: string;
  verdictText: string;
  proverb: { ar: string; en: string };
  learned?: string | undefined;
};
export type FinaleBeatKind = 'rise' | 'clash' | 'truth' | 'verdict' | 'proverb' | 'learned';
export type FinaleBeat = { kind: FinaleBeatKind; label: string; text: string; sub?: string };

const lines = (s: string): string[] => s.split(/\n+/).map((x) => x.trim()).filter(Boolean);
const sentences = (s: string): string[] => (s.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? []).map((x) => x.trim()).filter(Boolean);

export function buildFinaleBeats(i: FinaleInput): FinaleBeat[] {
  const out: FinaleBeat[] = [];
  lines(i.explanation).slice(0, 4).forEach((t, n) => out.push({ kind: 'rise', label: n === 0 ? 'The surfacing' : '', text: t }));
  i.genuineContradictions.slice(0, 3).forEach((t, n) => out.push({ kind: 'clash', label: n === 0 ? 'The lies that did not hold' : '', text: t }));
  const s = sentences(i.truth);
  for (let k = 0; k < s.length && out.filter((b) => b.kind === 'truth').length < 4; k += 2) {
    out.push({ kind: 'truth', label: k === 0 ? 'What really happened' : '', text: s.slice(k, k + 2).join(' ') });
  }
  out.push({ kind: 'verdict', label: 'The ruling stands', text: i.verdictText });
  out.push({ kind: 'proverb', label: 'The proverb', text: i.proverb.en, sub: i.proverb.ar });
  if (i.learned) out.push({ kind: 'learned', label: 'What you learned', text: i.learned });
  return out;
}
