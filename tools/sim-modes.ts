// Route-level checks for Survival and Duel on the local fake Redis (synthetic players, NOT real Reddit). Run against tools/devserver.ts.
import { caseById } from '../src/server/mystery/procedural.ts';
const B = 'http://localhost:8765';
const call = async (u: string, path: string, body?: unknown) => {
  const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'x-dev-user': u, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { code: r.status, j: (await r.json().catch(() => ({}))) as any };
};
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
await fetch(B + '/dev/reset');
const play = async (u: string, base: string, q: string, id: string, correct: boolean) => {
  const mc = caseById(id)!; const refs = mc.solution.decisive; const pairs = mc.solution.contradictions.flatMap((c) => c.pairs.slice(0, 1));
  for (const r of [...refs, ...pairs.flat()]) await call(u, `${base}/${r.startsWith('q:') ? 'ask' : 'inspect'}${q}`, { id: r.slice(2) });
  const wrong = mc.verdicts.find((v) => v.id !== mc.solution.verdictId)!.id;
  return call(u, `${base}/verdict${q}`, correct ? { verdictId: mc.solution.verdictId, reasonId: mc.solution.reasonId, support: refs, contradictions: pairs } : { verdictId: wrong, reasonId: mc.reasons[0]!.id, support: [], contradictions: [] });
};
// ---- survival
const st = await call('sv_a', '/api/survival/state'); ok(st.j.status === 'ok' && !!st.j.mystery, 'survival state gives a case, no answers: ' + !JSON.stringify(st.j).includes('"solution"'));
let r = await play('sv_a', '/api/survival', '', st.j.mystery.id, true); ok(r.j.status === 'ok' && r.j.survival.streak === 1, 'survival correct verdict -> streak 1');
const dup = await play('sv_a', '/api/survival', '', st.j.mystery.id, true); ok(dup.code !== 200, 'survival second verdict on the same case rejected');
const nx = await call('sv_a', '/api/survival/next', {}); ok(nx.j.status === 'ok' && nx.j.mystery.id !== st.j.mystery.id, 'survival next gives a different case');
r = await play('sv_a', '/api/survival', '', nx.j.mystery.id, false); ok(r.j.survival.over === true && r.j.survival.best === 1, `survival wrong verdict ends run (best ${r.j.survival.best})`);
const other = await call('sv_b', '/api/survival/state'); ok(other.j.survival.streak === 0, 'survival: another player is untouched');
const rk = await call('sv_a', '/api/mystery/hub'); ok(rk.j.weekly?.total === 0 || rk.j.weekly === undefined || rk.j.weekly.total === 0, 'survival never writes the ranked weekly board');
// ---- duel
const cr = await call('du_a', '/api/duel/create', {}); ok(cr.j.status === 'ok' && !!cr.j.code, 'duel create ' + cr.j.code);
const code = cr.j.code as string; const q = `?d=${code}`;
const third = await call('du_c', '/api/duel/state' + q); ok(third.code >= 400, 'duel: a stranger cannot open it before joining');
const jn = await call('du_b', '/api/duel/join', { code }); ok(jn.j.status === 'ok', 'duel join as second player');
const jn3 = await call('du_c', '/api/duel/join', { code }); ok(jn3.code === 409, 'duel: a third player is refused');
const sa = await call('du_a', '/api/duel/state' + q), sb = await call('du_b', '/api/duel/state' + q);
ok(sa.j.mystery.id === sb.j.mystery.id && sa.j.mystery.questionBudget === sb.j.mystery.questionBudget, 'duel: identical case and budget for both');
ok(!JSON.stringify(sa.j).includes('"solution"'), 'duel state has no answer key');
const va = await play('du_a', '/api/duel', q, sa.j.mystery.id, true); ok(va.j.status === 'ok', 'duel A delivers a correct verdict, score ' + va.j.reveal?.breakdown.total);
const mid = await call('du_a', '/api/duel/state' + q); ok(!mid.j.duel.outcome || mid.j.duel.outcome.winner === undefined, 'duel: no winner before B finishes: ' + JSON.stringify(mid.j.duel.outcome ?? null));
const vb = await play('du_b', '/api/duel', q, sb.j.mystery.id, false); ok(vb.j.status === 'ok', 'duel B delivers a wrong verdict, score ' + vb.j.reveal?.breakdown.total);
const fin = await call('du_a', '/api/duel/state' + q); ok(fin.j.duel.outcome?.winner === 'me', 'duel: A wins on server score: ' + JSON.stringify(fin.j.duel.outcome));
const finB = await call('du_b', '/api/duel/state' + q); ok(finB.j.duel.outcome?.winner === 'them', 'duel: B sees it as a loss');
const dv = await play('du_a', '/api/duel', q, sa.j.mystery.id, true); ok(dv.code !== 200, 'duel: second verdict rejected');
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
