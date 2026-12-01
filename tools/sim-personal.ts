// Simulation (synthetic players on the local fake Redis, NOT real Reddit). Run against tools/devserver.ts.
import { MYSTERIES } from '../src/server/mystery/registry.ts';
import { proceduralCase } from '../src/server/mystery/procedural.ts';
const B = 'http://localhost:8765';
const call = async (u: string, path: string, body?: unknown) => {
  const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'x-dev-user': u, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { code: r.status, j: (await r.json()) as any };
};
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
await fetch(B + '/dev/reset');
const users = ['sim_ann', 'sim_bo', 'sim_cy'];
const first: Record<string, string> = {};
for (const u of users) { const s = await call(u, '/api/personal/state'); first[u] = s.j.mystery.id; const s2 = await call(u, '/api/personal/state'); ok(s2.j.mystery.id === first[u], `${u}: refresh keeps the same case (${first[u]})`); }
ok(new Set(Object.values(first)).size >= 2, 'players get different first cases: ' + JSON.stringify(first));
// play: ann perfect, bo wrong on purpose, cy asks nothing and guesses
const solve = async (u: string, mode: 'perfect' | 'wrong') => {
  const st = (await call(u, '/api/personal/state')).j; const mc = (MYSTERIES.find((m) => m.id === st.mystery.id) ?? proceduralCase(st.mystery.id))!;
  const refs = mc.solution.decisive;
  for (const r of refs) await call(u, r.startsWith('q:') ? '/api/personal/ask' : '/api/personal/inspect', { id: r.slice(2) });
  const wrong = mc.verdicts.find((v) => v.id !== mc.solution.verdictId)!.id;
  const pairs = mc.solution.contradictions.flatMap((c) => c.pairs.slice(0, 1));
  for (const [a, b] of pairs) for (const r of [a, b]) await call(u, r.startsWith('q:') ? '/api/personal/ask' : '/api/personal/inspect', { id: r.slice(2) });
  const v = mode === 'perfect' ? { verdictId: mc.solution.verdictId, reasonId: mc.solution.reasonId, support: refs, contradictions: pairs } : { verdictId: wrong, reasonId: mc.reasons[0]!.id, support: [], contradictions: [] };
  return { mc, res: await call(u, '/api/personal/verdict', v) };
};
const a = await solve('sim_ann', 'perfect'); const b = await solve('sim_bo', 'wrong');
ok(a.res.j.status === 'ok' && a.res.j.reveal.breakdown.total >= 85, `ann perfect-path score ${a.res.j.reveal?.breakdown.total}`);
ok(b.res.j.status === 'ok' && b.res.j.reveal.breakdown.total < a.res.j.reveal.breakdown.total, `bo wrong verdict scores lower: ${b.res.j.reveal?.breakdown.total}`);
const dup = await call('sim_ann', '/api/personal/verdict', { verdictId: 'x', reasonId: 'y', support: [], contradictions: [] });
ok(dup.code !== 200, 'second verdict on the same case is rejected (no duplicate reward)');
const st2 = (await call('sim_ann', '/api/personal/state')).j;
ok(st2.session?.done === true && !!st2.reveal, 'finished case reloads as done with its ruling (returning to the hub)');
const again = await solve('sim_ann', 'perfect'); ok(again.res.code === 409, 'a second REAL verdict on a finished case is rejected (no duplicate reward)');
ok((await call('sim_ann', '/api/personal/state')).j.world.finished === 1, 'history still has one entry');
const ba = await call('sim_ann', '/api/mystery/hub');
ok(ba.j.profile.xp === 0 && ba.j.weekly.total === 0, 'personal play adds no ranked XP or weekly board entries');
for (const u of ['sim_ann', 'sim_bo']) await call(u, '/api/personal/decide', { choice: 'mercy' }); // next case now requires the story decision
const na = (await call('sim_ann', '/api/personal/next', {})).j, nb = (await call('sim_bo', '/api/personal/next', {})).j;
ok(na.mystery.id !== first.sim_ann, 'ann never gets the finished case again: ' + na.mystery.id);
ok(nb.world.tier === 'standard' || nb.world.tier === 'gentle', 'bo tier after one bad score: ' + nb.world.tier);
const c = (await call('sim_cy', '/api/personal/state')).j;
ok(c.world.finished === 0 && c.session.asked.length === 0, 'cy state untouched by ann/bo');
const s1 = await call('sim_ann', '/api/personal/state'); const s2 = await call('sim_ann', '/api/personal/state');
ok(JSON.stringify(s1.j) === JSON.stringify(s2.j), 'reconnect returns identical world');
const anon = await call('', '/api/personal/state'); void anon;
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
