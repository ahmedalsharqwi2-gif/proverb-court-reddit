// Leak check: toPublic(case) must not expose the solution before delivery.
import { toPublic } from '../../src/server/mystery/engine.ts';
import { publicSpec as v3PublicSpec } from '../../src/server/mystery/puzzles-v3/index.ts';
import { loadAll } from './lib.ts';

const FORBIDDEN_KEYS = ['solution', 'decisive', 'truth', 'missed', 'explanation', 'proverb', 'sources', 'answer', 'detail', 'verdictId', 'reasonId', 'contradictions', 'note', 'stamp'];
const { cases, problems } = loadAll();
const failures: string[] = [...problems.map((p) => `LOAD ${p}`)];
const keysSeen = (o: unknown, out: string[] = []): string[] => {
  if (Array.isArray(o)) o.forEach((x) => keysSeen(x, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { out.push(k); keysSeen(v, out); }
  return out;
};
const frag = (s: string) => s.trim().slice(0, 40);
let clean = 0, checks = 0;
for (const { c } of cases) {
  const pub = toPublic(c); const j = JSON.stringify(pub); const bad: string[] = [];
  const k = keysSeen({ ...pub, puzzles: undefined }); // puzzle specs have their own checks (src/server/mystery/case-puzzles.test.ts)
  for (const f of FORBIDDEN_KEYS) if (k.includes(f)) bad.push(`key "${f}" present`); checks += FORBIDDEN_KEYS.length;
  // text of answer-like fields must not appear; check by long-ish fragments to avoid short-word false positives
  const texts: Array<[string, string]> = [
    ['solution.truth', c.solution.truth], ['explanation', c.explanation], ['proverb.en', c.proverb.en], ['proverb.ar', c.proverb.ar], ['proverb.note', c.proverb.note],
    ...c.proverb.sources.map((s, i) => [`proverb.sources[${i}]`, s] as [string, string]),
    ...c.questions.map((q) => [`answer ${q.id}`, q.answer] as [string, string]),
    ...c.evidence.map((e) => [`evidence.detail ${e.id}`, e.detail] as [string, string]),
    ...Object.entries(c.solution.missed).map(([r, t]) => [`missed ${r}`, t] as [string, string]),
    ...c.solution.contradictions.map((x) => [`contradiction ${x.id}`, x.summary] as [string, string]),
  ];
  for (const [label, t] of texts) { checks++; if (t && t.trim().length >= 12 && j.includes(frag(t))) bad.push(`text of ${label} appears`); }
  // The solution ids themselves: verdict/reason ids appear as choice ids by design (all choices are listed); flag only when the
  // public projection marks one apart or any decisive ref string is present.
  for (const r of c.solution.decisive) { checks++; if (j.includes(`"${r}"`)) bad.push(`decisive ref ${r} present`); }
  const verdictChoice = pub.verdicts.find((v) => v.id === c.solution.verdictId);
  checks++; if (!verdictChoice) bad.push('verdict list lacks the solution (unexpected)');
  checks++; if (pub.verdicts.some((v) => Object.keys(v).some((x) => x !== 'id' && x !== 'text'))) bad.push('verdict choice has extra field');
  checks++; if (pub.reasons.some((v) => Object.keys(v).some((x) => x !== 'id' && x !== 'text'))) bad.push('reason choice has extra field');
  if (bad.length) bad.forEach((b) => failures.push(`${c.id}: ${b}`)); else clean++;
}
// V3 puzzle public specs (scale, inn, confront, board, docs, marks, seals): hidden key data
// (real masses, room-key truth, crack tables, fragment order, cipher text) must never project.
// Note: confront statements legitimately carry the witness's spoken "answer" text; that is public by design.
const V3_FORBIDDEN = ['"mass"', 'canOpenRoom6At7thBell', '"cracks"', 'deflectLine', 'holdLine', 'answerOrder', '"plaintext"'];
for (const kind of ['scale', 'inn', 'confront', 'board', 'docs', 'marks', 'seals']) {
  const j = JSON.stringify(v3PublicSpec(kind));
  for (const f of V3_FORBIDDEN) { checks++; if (j.includes(f)) failures.push(`v3 ${kind}: public spec contains ${f}`); }
}

// Informational bias stats: is the correct option guessable by position or length?
let rLongest = 0, vLongest = 0, rFirst = 0, vFirst = 0, nr = 0;
for (const { c } of cases) {
  const longest = (arr: Array<{ id: string; text: string }>, id: string) => { const m = Math.max(...arr.map((x) => x.text.length)); const w = arr.filter((x) => x.text.length === m); return w.length === 1 && w[0]!.id === id; };
  nr++; if (longest(c.reasons, c.solution.reasonId)) rLongest++; if (longest(c.verdicts, c.solution.verdictId)) vLongest++;
  if (c.reasons[0]?.id === c.solution.reasonId) rFirst++; if (c.verdicts[0]?.id === c.solution.verdictId) vFirst++;
}
console.log(`LEAKS  cases=${cases.length} checks=${checks}`);
console.log(`FAILURES (${failures.length}):`); failures.forEach((f) => console.log('  FAIL ' + f));
console.log(`cases with clean public projection: ${clean}/${cases.length}`);
console.log(`bias (informational): correct reason is uniquely longest in ${rLongest}/${nr}, correct verdict uniquely longest in ${vLongest}/${nr}; correct reason listed first in ${rFirst}/${nr}, verdict first in ${vFirst}/${nr}`);
console.log('NOTE: the solution verdict/reason ids appear in the public verdict/reason lists by design (all options are listed); that is not counted as a leak unless an option is marked or has extra fields.');

// Built-client scan: the shipped browser bundle (js, source maps, html, static assets under dist/client)
// must not carry server-only key data. Runs only when a build exists; the gate builds before verifying.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const distClient = join(process.cwd(), 'dist', 'client');
if (existsSync(distClient)) {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const BUNDLE_FORBIDDEN = ['"mass"', 'canOpenRoom6At7thBell', 'deflectLine', 'holdLine', 'answerOrder', '"plaintext"'];
  for (const f of walk(distClient)) {
    if (!/\.(js|mjs|map|html|json|txt)$/.test(f)) continue;
    const text = readFileSync(f, 'utf8');
    for (const bad of BUNDLE_FORBIDDEN) { checks++; if (text.includes(bad)) failures.push(`dist/client ${f}: bundle contains ${bad}`); }
  }
  console.log('bundle scan: dist/client checked');
} else {
  console.log('bundle scan: dist/client not present (skipped; run the production build first)');
}
process.exit(failures.length ? 1 : 0);
