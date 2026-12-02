// Solvability harness: validateCase + simulated plays through the real engine functions.
import { ask, deliver, inspect, newSession, validateCase, SCORING } from '../../src/server/mystery/engine.ts';
import type { MysteryCase } from '../../src/server/mystery/engine.ts';
import type { MysterySession } from '../../src/shared/mystery-types.ts';
import { loadAll } from './lib.ts';

type Ref = string;
const HIGH = 85; // "high score" threshold used by this harness (max 100)

function discover(c: MysteryCase, refs: Ref[]): { s: MysterySession; err?: string } {
  let s = newSession(c);
  for (const r of refs) {
    const id = r.slice(2);
    const step = r.startsWith('q:') ? ask(c, s, id) : inspect(c, s, id);
    if (!step.ok) return { s, err: `${r}: ${step.message}` };
    s = step.session;
  }
  return { s };
}

/** Cheapest pair per contradiction group (fewest new question refs), as a strong player would pick. */
function planRefs(c: MysteryCase) {
  const refs = new Set<Ref>(c.solution.decisive);
  const pairs: Array<[Ref, Ref]> = [];
  for (const k of c.solution.contradictions) {
    const cost = (p: [Ref, Ref]) => p.filter((r) => r.startsWith('q:') && !refs.has(r)).length;
    const best = [...k.pairs].sort((a, b) => cost(a) - cost(b))[0];
    if (best) { pairs.push(best); best.forEach((r) => refs.add(r)); }
  }
  return { refs: [...refs], pairs };
}

const { cases, problems } = loadAll();
const failures: string[] = [];
const fail = (id: string, m: string) => failures.push(`${id}: ${m}`);
for (const p of problems) failures.push(`LOAD ${p}`);
const scores: number[] = [];
let validOk = 0, pathOk = 0, guessOk = 0, wrongOk = 0;

for (const { c } of cases) {
  const v = validateCase(c);
  if (v.length) { v.forEach((m) => fail(c.id, `validateCase: ${m}`)); } else validOk++;
  try {
    const { refs, pairs } = planRefs(c);
    const { s, err } = discover(c, refs);
    if (err) { fail(c.id, `decisive path not playable: ${err}`); continue; }
    const support = c.solution.decisive.slice(0, c.maxSupport);
    const good = deliver(c, s, { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support, contradictions: pairs.slice(0, c.maxContradictions) });
    if (!good.ok) { fail(c.id, `correct delivery rejected: ${good.message}`); continue; }
    const t = good.reveal.breakdown.total; scores.push(t);
    let ok = true;
    if (!good.reveal.verdictCorrect) { fail(c.id, 'decisive path: verdict not correct'); ok = false; }
    if (t < HIGH) { fail(c.id, `decisive path score ${t} < ${HIGH}`); ok = false; }
    if (ok) pathOk++;

    // no-evidence guess with the right verdict
    const g = deliver(c, newSession(c), { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: [], contradictions: [] });
    if (!g.ok) fail(c.id, `guess rejected: ${g.message}`);
    else if (g.reveal.breakdown.verdict > SCORING.unsupportedVerdict || g.reveal.breakdown.total >= 60 || g.reveal.breakdown.total >= t) fail(c.id, `no-evidence guess scored ${g.reveal.breakdown.total} (verdict pts ${g.reveal.breakdown.verdict})`);
    else guessOk++;

    // wrong verdict with the full evidence
    const wrongV = c.verdicts.find((x) => x.id !== c.solution.verdictId);
    if (!wrongV) fail(c.id, 'no alternative verdict to test');
    else {
      const w = deliver(c, s, { verdictId: wrongV.id, reasonId: c.solution.reasonId, support, contradictions: pairs.slice(0, c.maxContradictions) });
      if (!w.ok) fail(c.id, `wrong-verdict delivery rejected: ${w.message}`);
      else if (w.reveal.verdictCorrect || w.reveal.breakdown.verdict !== 0 || w.reveal.breakdown.total >= t) fail(c.id, `wrong verdict scored ${w.reveal.breakdown.total} vs correct ${t}`);
      else wrongOk++;
    }
  } catch (e) { fail(c.id, `exception: ${(e as Error).message}`); }
}

const n = cases.length;
const min = scores.length ? Math.min(...scores) : NaN, avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : NaN;
console.log(`SOLVABILITY  cases=${n} (registry + campaign/ cases found)`);
console.log(`FAILURES (${failures.length}):`); failures.forEach((f) => console.log('  FAIL ' + f));
console.log(`validateCase clean:        ${validOk}/${n}`);
console.log(`decisive path >= ${HIGH}:      ${pathOk}/${n}  (min ${min}, avg ${avg.toFixed(1)})`);
console.log(`no-evidence guess low:     ${guessOk}/${n}`);
console.log(`wrong verdict scores less: ${wrongOk}/${n}`);
process.exit(failures.length ? 1 : 0);
