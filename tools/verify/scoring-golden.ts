// Golden check: ranked scoring is 50 verdict / 30 reasoning (15 reason + 15 clashes) / 20 evidence, unchanged.
// Expected values are derived BY HAND from the rules and the merchant-chest case data, not copied from engine output.
// merchant chest: decisive = e:receipt, q:umm-dawn, q:karim-home; clash groups c-dawn (1 pair) and c-key (2 pairs); right verdict 'karim', right reason 'r-contradicted'.
import { Hono } from 'hono';
import { ask, deliver, inspect, newSession, SCORING } from '../../src/server/mystery/engine.ts';
import { MERCHANT_CHEST as C } from '../../src/server/mystery/merchant-chest.ts';
import { mystery } from '../../src/server/routes/mystery.ts';
import { reset, setUser } from '../fake-devvit.ts';
import type { MysterySession } from '../../src/shared/mystery-types.ts';

let fails = 0, n = 0;
const eq = (label: string, got: unknown, want: unknown) => { n++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); };

eq('SCORING constants', SCORING, { verdict: 50, unsupportedVerdict: 25, reason: 15, contradictions: 15, evidence: 20, minDecisiveForVerdict: 2 });
eq('maximum = 100', SCORING.verdict + SCORING.reason + SCORING.contradictions + SCORING.evidence, 100);

const play = (qs: string[], ev: string[]): MysterySession => {
  let s = newSession(C);
  for (const q of qs) { const r = ask(C, s, q); if (!r.ok) throw new Error(q); s = r.session; }
  for (const e of ev) { const r = inspect(C, s, e); if (!r.ok) throw new Error(e); s = r.session; }
  return s;
};
const full = play(['karim-home', 'umm-dawn', 'karim-key'], ['receipt', 'map']);
const V = 'karim', R = 'r-contradicted';
const sup = ['e:receipt', 'q:umm-dawn', 'q:karim-home'];
const both: Array<[string, string]> = [['q:karim-home', 'q:umm-dawn'], ['q:karim-key', 'e:receipt']];
const row = (label: string, s: MysterySession, req: { verdictId: string; reasonId: string; support: string[]; contradictions: Array<[string, string]> }, want: { verdict: number; reasoning: number; evidence: number; total: number }) => {
  const r = deliver(C, s, req); if (!r.ok) { n++; fails++; console.log(`FAIL ${label}: rejected ${r.message}`); return; }
  const b = r.reveal.breakdown; eq(label, { verdict: b.verdict, reasoning: b.reasoning, evidence: b.evidence, total: b.total, xp: b.xp }, { ...want, xp: want.total });
  eq(label + ' maxes', [b.verdictMax, b.reasoningMax, b.evidenceMax], [50, 30, 20]);
};
// A perfect: 50 + (15+15) + 20
row('A perfect play', full, { verdictId: V, reasonId: R, support: sup, contradictions: both }, { verdict: 50, reasoning: 30, evidence: 20, total: 100 });
// B right verdict, right reason, one clash group of two: 50 + (15 + round(7.5)=8) + 20
row('B one clash group', full, { verdictId: V, reasonId: R, support: sup, contradictions: [both[0]!] }, { verdict: 50, reasoning: 23, evidence: 20, total: 93 });
// C wrong verdict, everything else perfect: 0 + 30 + 20
row('C wrong verdict', full, { verdictId: 'nadia', reasonId: R, support: sup, contradictions: both }, { verdict: 0, reasoning: 30, evidence: 20, total: 50 });
// D right verdict, wrong reason: 50 + (0+15) + 20
row('D wrong reason', full, { verdictId: V, reasonId: 'r-motive', support: sup, contradictions: both }, { verdict: 50, reasoning: 15, evidence: 20, total: 85 });
// E right verdict, nothing found: a guess, 15 + halved reasoning 7 (deduction scoring)
row('E guess, no evidence', newSession(C), { verdictId: V, reasonId: R, support: [], contradictions: [] }, { verdict: 15, reasoning: 7, evidence: 0, total: 22 });
// F only 2 of 3 decisive found and cited: verdict 50 (min 2 decisive), reason 15, no clashes, evidence round(20*2/3)=13
row('F two decisive found', play(['karim-home', 'umm-dawn'], []), { verdictId: V, reasonId: R, support: ['q:umm-dawn', 'q:karim-home'], contradictions: [] }, { verdict: 50, reasoning: 15, evidence: 13, total: 78 });
// G one decisive cited plus two wrong: only one decisive cited, partial verdict 38; evidence 0
row('G wrong support', play(['karim-home', 'umm-dawn'], ['lock', 'invite', 'receipt']), { verdictId: V, reasonId: R, support: ['q:umm-dawn', 'e:lock', 'e:invite'], contradictions: [] }, { verdict: 38, reasoning: 15, evidence: 0, total: 53 });
// H one right clash group plus one false pair (max is 2 pairs): clashes round(7.5*1 - 4*1) = round(3.5) = 4 -> 50 + (15+4) + 20 = 89
row('H one false clash', play(['karim-home', 'umm-dawn', 'karim-key'], ['receipt', 'lock', 'map']), { verdictId: V, reasonId: R, support: sup, contradictions: [both[0]!, ['e:lock', 'e:map']] }, { verdict: 50, reasoning: 19, evidence: 20, total: 89 });

// Route level: the ranked endpoint must store exactly the engine total on the daily and weekly boards.
const app = new Hono(); app.route('/api/mystery', mystery);
const post = async (p: string, body: unknown) => (await app.request(`http://x/api/mystery/${C.id}${p}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })).json() as Promise<any>;
reset(); setUser('golden_user');
for (const q of ['karim-home', 'umm-dawn', 'karim-key']) await post('/ask', { id: q });
for (const e of ['receipt', 'map']) await post('/inspect', { id: e });
const out = await post('/verdict', { verdictId: V, reasonId: R, support: sup, contradictions: both });
eq('route: status ok and total 100', [out.status, out.reveal?.breakdown?.total, out.reveal?.breakdown?.verdictMax, out.reveal?.breakdown?.reasoningMax, out.reveal?.breakdown?.evidenceMax], ['ok', 100, 50, 30, 20]);
eq('route: daily board holds exactly the total', out.reveal?.community?.top?.[0], { user: 'golden_user', score: 100 });
const again = await post('/verdict', { verdictId: V, reasonId: R, support: sup, contradictions: both });
eq('route: second verdict rejected', again.status, 'error');

console.log(`\nSCORING GOLDEN: ${n - fails}/${n} checks passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
