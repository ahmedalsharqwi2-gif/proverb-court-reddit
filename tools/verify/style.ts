// Style-tell check: can the correct reason be guessed from wording style alone (no clues read)?
// Blind guesser = pick the reason option with the highest style score (ties split evenly).
// Chance with 4 options = 25%. Prints overall expected win rate, per-feature rates, and the worst cases.
import { loadAll } from './lib.ts';

export const FEATURES: Record<string, RegExp> = {
  contrast: /\b(though|yet|although|while)\b/i,
  said: /\b(said|says|denied|claimed|swore|told|insisted)\b/i,
  but: /\bbut\b/i,
  records: /\b(receipt|register|ledger|log|slip|record|book)s?\b/i,
  hedge: /\b(could|might|may|nobody|anyone)\b/i,
};
export const score = (t: string): number =>
  (FEATURES.contrast.test(t) ? 1 : 0) + (FEATURES.said.test(t) ? 1 : 0) + ((t.match(/,/g) ?? []).length >= 3 ? 1 : 0) +
  (FEATURES.records.test(t) ? 1 : 0) + (FEATURES.but.test(t) ? 1 : 0) - (FEATURES.hedge.test(t) ? 1 : 0);

const { cases } = loadAll();
let win = 0; const rows: Array<{ id: string; gap: number; share: number }> = [];
const fc: Record<string, [number, number]> = {}; let nc = 0, nw = 0;
for (const { c } of cases) {
  const sc = c.reasons.map((r) => ({ id: r.id, s: score(r.text), t: r.text }));
  const right = sc.find((x) => x.id === c.solution.reasonId)!;
  const top = Math.max(...sc.map((x) => x.s)); const tied = sc.filter((x) => x.s === top);
  const share = right.s === top ? 1 / tied.length : 0; win += share;
  const maxWrong = Math.max(...sc.filter((x) => x !== right).map((x) => x.s));
  rows.push({ id: c.id, gap: right.s - maxWrong, share });
  for (const x of sc) {
    const k = x === right; k ? nc++ : nw++;
    for (const [n, re] of Object.entries(FEATURES)) { fc[n] ??= [0, 0]; if (re.test(x.t)) fc[n][k ? 0 : 1]++; }
    const com = (x.t.match(/,/g) ?? []).length >= 3; fc.commas3 ??= [0, 0]; if (com) fc.commas3[k ? 0 : 1]++;
  }
}
console.log(`style-guess expected win rate: ${(100 * win / cases.length).toFixed(1)}% over ${cases.length} cases (chance 25%)`);
for (const [n, [a, b]] of Object.entries(fc)) console.log(`  ${n.padEnd(9)} correct ${(100 * a / nc).toFixed(0)}%  wrong ${(100 * b / nw).toFixed(0)}%`);
rows.sort((a, b) => b.gap - a.gap);
console.log('worst cases (gap>=2):', rows.filter((r) => r.gap >= 2).map((r) => `${r.id}(${r.gap})`).join(' '));
const max = Number(process.env.STYLE_MAX ?? 100);
process.exit(100 * win / cases.length <= max ? 0 : 1);
