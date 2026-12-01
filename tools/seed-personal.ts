// Local demo helper: plays N personal cases as the dev user (synthetic, fake Redis). Not real Reddit.
import { MYSTERIES } from '../src/server/mystery/registry.ts';
import { proceduralCase } from '../src/server/mystery/procedural.ts';
const B = 'http://localhost:8765'; const U = 'devplayer'; const N = Number(process.argv[2] ?? 3);
const call = async (path: string, body?: unknown) => (await (await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'x-dev-user': U, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })).json()) as any;
await fetch(B + '/dev/reset');
for (let i = 0; i < N; i++) {
  const st = await call('/api/personal/state'); const mc = (MYSTERIES.find((m) => m.id === st.mystery.id) ?? proceduralCase(st.mystery.id))!;
  const refs = mc.solution.decisive; const pairs = mc.solution.contradictions.flatMap((c) => c.pairs.slice(0, 1));
  for (const r of [...refs, ...pairs.flat()]) await call(r.startsWith('q:') ? '/api/personal/ask' : '/api/personal/inspect', { id: r.slice(2) });
  const wrong = i === 1 ? mc.verdicts.find((v) => v.id !== mc.solution.verdictId)!.id : mc.solution.verdictId;
  const r = await call('/api/personal/verdict', { verdictId: wrong, reasonId: i === 1 ? mc.reasons[0]!.id : mc.solution.reasonId, support: i === 1 ? [] : refs, contradictions: i === 1 ? [] : pairs });
  console.log(mc.id, r.status, r.reveal?.breakdown.total);
  await call('/api/personal/next', {});
}
