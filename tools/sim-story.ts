// Two synthetic profiles on the local fake Redis (NOT real Reddit). Same skill, opposite decisions: do the adventures diverge?
import { MYSTERIES } from '../src/server/mystery/registry.ts';
import { proceduralCase } from '../src/server/mystery/procedural.ts';
const B = 'http://localhost:8765';
const call = async (u: string, path: string, body?: unknown) => { const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'x-dev-user': u, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { code: r.status, j: (await r.json()) as any }; };
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
await fetch(B + '/dev/reset');
const solve = async (u: string) => {
  const st = (await call(u, '/api/personal/state')).j; const mc = (MYSTERIES.find((m) => m.id === st.mystery.id) ?? proceduralCase(st.mystery.id))!;
  const refs = mc.solution.decisive; const pairs = mc.solution.contradictions.flatMap((c) => c.pairs.slice(0, 1));
  for (const r of [...refs, ...pairs.flat()]) await call(u, r.startsWith('q:') ? '/api/personal/ask' : '/api/personal/inspect', { id: r.slice(2) });
  return (await call(u, '/api/personal/verdict', { verdictId: mc.solution.verdictId, reasonId: mc.solution.reasonId, support: refs, contradictions: pairs })).code;
};
const log: Record<string, any[]> = { mia: [], omar: [] };
const run = { mia: 'mercy', omar: 'firm' } as const;
for (let round = 0; round < 4; round++) for (const u of ['mia', 'omar'] as const) {
  const before = (await call(u, '/api/personal/state')).j;
  const early = (await call(u, '/api/personal/next', {})); // must be refused while unfinished? (unfinished stays)
  void early;
  ok((await solve(u)) === 200, `${u} round ${round + 1}: verdict accepted`);
  const blocked = await call(u, '/api/personal/next', {});
  ok(blocked.code === 409, `${u}: cannot skip the decision`);
  const d = await call(u, '/api/personal/decide', { choice: run[u] }); ok(d.code === 200, `${u}: decision stored`);
  ok((await call(u, '/api/personal/decide', { choice: run[u] === 'mercy' ? 'firm' : 'mercy' })).code === 409, `${u}: decision cannot be changed`);
  const st = (await call(u, '/api/personal/state')).j;
  let side = undefined as boolean | undefined; if (st.world.story.offer) { side = true; log[u]!.push('OFFER ' + st.world.story.offer.kind); }
  const nx = (await call(u, '/api/personal/next', side === undefined ? {} : { side })).j;
  log[u]!.push({ case: nx.mystery.id, letter: nx.world.story.letter?.from, side: nx.world.story.side?.name }); void before;
}
const a = log.mia!, b = log.omar!;
ok(JSON.stringify(a) !== JSON.stringify(b), 'adventures differ in story data');
const pa = (await call('mia', '/api/personal/state')).j.world.story, pb = (await call('omar', '/api/personal/state')).j.world.story;
ok(pa.lean === 'mercy' && pb.lean === 'firm', `leans persisted: ${pa.lean} / ${pb.lean}`);
ok(pa.letter?.from !== pb.letter?.from && pa.letter?.text !== pb.letter?.text, 'letters differ: ' + pa.letter?.from + ' / ' + pb.letter?.from);
ok(a.some((x) => typeof x === 'string') && b.some((x) => typeof x === 'string'), 'both got a side quest offer after two matching decisions');
ok(a.filter((x: any) => x.case && !x.case.startsWith('gen:')).length > b.filter((x: any) => x.case && !x.case.startsWith('gen:')).length, 'mercy path drew more curated cases than firm path');
const again = (await call('mia', '/api/personal/state')).j.world.story; ok(JSON.stringify(again) === JSON.stringify(pa), 'story persists across reloads');
const hub = await call('mia', '/api/mystery/hub'); ok(hub.j.profile.xp === 0, 'still no ranked XP from personal play');
console.log(JSON.stringify({ mia: a, omar: b }, null, 1).slice(0, 1800));
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
