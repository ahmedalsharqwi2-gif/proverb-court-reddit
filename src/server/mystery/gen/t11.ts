/** Template 11 (spec C): Coded tally. Same two-attribute truth as t9, plus a substitution cipher that corroborates the case.
 *  The cipher is a self-contained side check: no decisive ref or contradiction pair depends on it. */
import { Rng } from './core.ts';
import { assemble } from './assemble.ts';
import type { Proverb } from './assemble.ts';
import { PROVERBS } from './proverbs.ts';
import { buildDual } from './t9.ts';
import type { Attr, DTheme } from './t9.ts';

const attrs = (place: string): [Attr, Attr] => [
  { a: 'payment', good: 'unpaid', bad: 'paid', label: 'the payment record', evGood: (n) => `The tally keeper's cash tin shows no coin received from ${n} for the pickup.`, witGood: (n) => `I saw ${n} leave with the goods and put no coin on the counter.`, evBad: (n) => `The cash tin shows ${n} paid in coin for every pickup.`, witBad: (n) => `${n} always paid in coin. I watched the coins counted.`, claimQ: 'Do you pay for your pickups?', claimLie: 'Always in coin, every time.', honestGood: 'Not this time. I was told to settle later.', honestBad: 'Always in coin. Ask the tally keeper.', short: (n, g) => (g ? `${n} paid nothing for the pickup.` : `${n} paid in coin.`) },
  { a: 'night', good: 'signed', bad: 'none', label: 'the night watch slate', evGood: (n) => `The night watch slate carries ${n}'s own signature after dark.`, witGood: (n) => `I saw ${n} sign the watch slate after dark.`, evBad: (n) => `The night watch slate has no signature of ${n} after dark.`, witBad: (n) => `${n} was never at ${place} after dark.`, claimQ: `Were you at ${place} after dark?`, claimLie: 'No. I was never there after dark.', honestGood: 'Yes, I came after dark and signed the slate.', honestBad: 'No. I was never there after dark.', short: (n, g) => (g ? `${n} signed the watch slate after dark.` : `${n} was not there after dark.`) },
];
type CTheme = DTheme & { goods: string; keyTitle: string; quantities: string[]; statuses: string[] };
const mk = (id: string, title: string, setting: string, place: string, object: string, goods: string, keyTitle: string, wit: string, witRole: string, fillers: DTheme['fillers']): CTheme => ({
  id, title, setting, place, object, objectCap: object.charAt(0).toUpperCase() + object.slice(1), goods, keyTitle, quantities: ['SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'TWELVE'], statuses: ['UNPAID', 'OWED'],
  roles: { culprit: 'courier', inn: ['supplier', 'night watch'] }, wit, witRole, attrs: attrs(place),
  consTitle: 'The tally and the watch slate', consGlance: 'Two records laid side by side.',
  consDetail: `A pickup left ${place} without payment, and it was taken after dark. The cash tin has no coin for it, and the night watch slate lists who came after dark. Whoever took the goods paid nothing and signed in after dark.`,
  consNote: 'The goods were taken unpaid and after dark, so the taker paid nothing and signed in after dark.',
  intro: `A pickup of ${goods} left ${place} and nobody can say who paid for it.`,
  reasonCorrect: 'The cash tin shows no coin from them, the watch slate carries their signature after dark, and both of their own answers are contradicted by reliable findings.',
  truth: (c) => `${c} took the ${goods} unpaid after dark and gave false answers about both.`,
  explanation: 'The empty cash tin and the signature on the watch slate fit only one person. People who paid in coin, or who never came after dark, are cleared. Anger about money or being close to the work proves nothing alone.',
  verdict: (n, r) => `${n}, the ${r}, took the ${goods} unpaid`, secrets: ['unpaid', 'dark', 'coin'], fillers,
});
const THEMES: CTheme[] = [
  mk('cooperage', 'The Cooper\'s Unpaid Barrels', 'Cooper\'s Yard, a made-up yard of barrel makers', 'the cooperage', 'the pickup of barrels', 'BARRELS', 'The carved signs on the door', 'Umm Sayed', 'Bread seller',
    [['Stave pile', 'object', 'A pile of staves.', 'Counted twice. Nothing missing.'], ['Hoop rack', 'object', 'A rack of iron hoops.', 'Rusty and dusty. Not touched.'], ['Yard gate', 'scene', 'A wide gate.', 'Open and shut all day. Nothing useful.'], ['Order board', 'letter', 'A board of orders.', 'Orders for the week. Nothing odd.']]),
  mk('dyeworks', 'The Dye Works Tally', 'Indigo Court, a made-up court of dye houses', 'the dye works', 'the pickup of dye jars', 'JARS', 'The marks scratched on the vat lid', 'Hoda', 'Lamp seller',
    [['Vat stirrer', 'object', 'A long wooden paddle.', 'Stained blue and dry. Not used that day.'], ['Rinse trough', 'scene', 'A stone trough.', 'Running as always. Nothing useful.'], ['Jar shelf', 'object', 'A shelf of jars.', 'Neat rows with a few gaps, all explained by the order book.'], ['Color chart', 'letter', 'A chart of shades.', 'Nothing about the pickup.']]),
  mk('bakery', 'The Bakery Credit Line', 'Oven Row, a made-up row of bakeries', 'the bakery', 'the pickup of loaves', 'LOAVES', 'The tally strokes on the oven door', 'Mona', 'Milk seller',
    [['Oven peel', 'object', 'A long wooden peel.', 'Floured and ready. Not used for the pickup.'], ['Flour bin', 'object', 'A bin of flour.', 'Half full. Not touched.'], ['Back lane', 'scene', 'A lane behind the shop.', 'Cart marks of many days. Nothing useful.'], ['Price board', 'letter', 'A board of prices.', 'Prices for the week. Nothing odd.']]),
];
const GLYPHS = ['▲', '●', '■', '◆', '◐', '◑', '◒', '◓', '▼', '◀', '▶', '✚', '✖', '≈', '★', '☾', '♦', '♣'];

/** Deterministic: same seed, same case. Returns null if no draft within 80 sub-seeds passes the validators. */
export function generateCipherCase(seed: string, proverbs: Proverb[] = PROVERBS) {
  for (let k = 0; k < 80; k++) {
    const rng = new Rng(`coded-tally:${seed}:${k}`);
    const t = rng.pick(THEMES);
    const spec: any = buildDual(rng, t, 'coded-tally');
    if (!spec) continue;
    const r = assemble(spec, rng, `gen-coded-tally-${seed}`, proverbs);
    if (!r.built) continue;
    const c: any = JSON.parse(JSON.stringify(r.built.c));
    const fillIdx = c.evidence.findIndex((e: any) => e.id.startsWith('fill'));
    if (fillIdx < 0) continue;
    const plaintext = `${rng.pick(t.quantities)} ${t.goods} ${rng.pick(t.statuses)}`;
    const letters = [...new Set(plaintext.replace(/[^A-Z]/g, '').split(''))];
    if (letters.length > GLYPHS.length) continue;
    const gl = rng.shuffle(GLYPHS); const table: Record<string, string> = {}; letters.forEach((l, i) => { table[l] = gl[i]!; });
    const ciphertext = plaintext.split(' ').map((w) => [...w].map((ch) => table[ch]).join('')).join(' / ');
    c.evidence[fillIdx] = { id: 'keysigns', title: t.keyTitle, kind: 'object', glance: 'Signs cut into wood, with a small table beside them.', detail: 'A row of cut signs and, beside it, a small table pairing each sign with a letter. The row is the shop\'s private record of one pickup.' };
    c.cipher = { type: 'substitution', title: t.keyTitle, prompt: 'Decode the line of signs, then type the words.', table, ciphertext, plaintext, wordSeparator: ' / ', answerRule: 'Case-insensitive, one space between words, checked server-side.', purpose: 'The line is the shop\'s own record of the pickup. It agrees that the goods went unpaid. It is a side check and proves nothing about who took them.', requiresEvidence: 'keysigns' };
    c.explanation += ` The decoded line reads "${plaintext}", which agrees with the empty cash tin but is not needed to prove who took the goods.`;
    return { c, spec, stats: r.built.stats };
  }
  return null;
}
