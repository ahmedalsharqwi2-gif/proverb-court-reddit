/** Illustrated assets. Portraits and props are chosen deterministically from what the case text says. They never encode guilt. */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };

const PROP_RULES: Array<[RegExp, string]> = [
  [/\bshelf|shelves|dust|rectangle/i, 'magnifier'],
  [/footprint|\btracks?\b|\bprints?\b|\bmud/i, 'footprints'], [/padlock|lock\b|latch|bolt/i, 'padlock'], [/\bkey|keys\b/i, 'key'],
  [/clock|\bwatch\b|hourglass|\bbell\b/i, 'clock'], [/\bchest\b|\bbox\b|\bcrate\b|casket/i, 'chest'], [/scale|weigh|balance|weight/i, 'scales'],
  [/jar|pot|vat|ewer|jug|urn|bottle|lamp|oil/i, 'jar'], [/purse|pouch|coin|bag|sack|wallet/i, 'pouch'],
  [/\bmap\b|\broute\b|\bchart\b/i, 'map'], [/ledger|register|tally|\bbook\b|\baccounts?\b/i, 'ledger'], [/diary|journal|note ?book/i, 'diary'],
  [/receipt|\bbill\b|\bslip\b|invoice|docket|voucher/i, 'receipt'], [/\bink\b|quill|\bpen\b/i, 'ink'],
  [/letter|message|note\b|envelope/i, 'letter'], [/certificate|document|deed|notice|contract|paper|will\b|manifest|record/i, 'document'],
];
const KIND_FALLBACK: Record<string, string> = { diary: 'diary', letter: 'letter', receipt: 'receipt', document: 'document', register: 'ledger', map: 'map', photo: 'document', scene: 'footprints', object: 'chest' };
/** Title first, then the one-line glance. Anything unmatched gets a neutral magnifier, never a wrong object. */
export const propFor = (title: string, kind: string, glance = ''): string => {
  for (const text of [title, glance]) for (const [re, f] of PROP_RULES) if (re.test(text)) return f;
  return kind === 'scene' || kind === 'object' ? 'magnifier' : (KIND_FALLBACK[kind] ?? 'magnifier');
};
export const propImg = (title: string, kind: string, size: number, alt = '', glance = ''): string =>
  `<img class="prop-img" src="art/props/${propFor(title, kind, glance)}.webp" alt="${alt.replace(/"/g, '')}" width="${size}" height="${size}" loading="lazy" decoding="async">`;

type Ch = { id: string; name: string; role: string; blurb: string };
const FEMALE = /\b(she|her|hers|woman|mother|grandmother|widow|daughter|sister|wife|aunt|mistress|lady)\b/i;
const MALE = /\b(he|his|him|man|father|grandfather|son|brother|husband|uncle|master|boy|lad)\b/i;
const GENERAL_M = ['man', 'elder', 'blue'], GENERAL_F = ['teal', 'basket'];
function portraitKey(c: Ch, caseId: string, taken: Set<string>): string {
  const text = `${c.role} ${c.blurb}`;
  const f = FEMALE.test(text) && !MALE.test(text);
  const m = MALE.test(text) && !FEMALE.test(text);
  const cand: string[] = [];
  if (/guard|watch|officer|constable|toll/i.test(c.role)) cand.push('guard');
  if (/scribe|clerk|writer|notary|teacher|scholar/i.test(c.role)) cand.push('scribe');
  if (/\bboy\b|apprentice|child|\bson\b|lad|youth/i.test(text)) cand.push('boy');
  if (/grandmother|old woman|widow|elderly/i.test(text) && !m) cand.push('grandma');
  const pool = [...cand.filter((k) => (k === 'grandma' ? !m : f ? k === 'grandma' : m ? k !== 'grandma' : true)),
    ...(f ? GENERAL_F : m ? GENERAL_M : [...GENERAL_M, ...GENERAL_F])];
  const start = hash(caseId + c.id) % pool.length;
  for (let i = 0; i < pool.length; i++) { const k = pool[(start + i) % pool.length]!; if (!taken.has(k)) return k; }
  return pool[start]!;
}
/** One distinct portrait per character in a case. Gender and role cues come only from the character's own written description. */
export function portraitsFor(caseId: string, chars: Ch[]): Record<string, string> {
  const taken = new Set<string>(); const out: Record<string, string> = {};
  for (const c of chars) { const k = portraitKey(c, caseId, taken); taken.add(k); out[c.id] = k; }
  return out;
}
export const portraitImg = (key: string, size: number, alt = ''): string =>
  `<img class="portrait-img" src="art/portraits/${key}.webp" alt="${alt.replace(/"/g, '')}" width="${size}" height="${size}" decoding="async">`;
export const hootImg = (pose: string, size: number): string =>
  `<img class="hoot-img" src="art/hoot/${pose}.webp" alt="" aria-hidden="true" width="${size}" height="${size}" decoding="async">`;
