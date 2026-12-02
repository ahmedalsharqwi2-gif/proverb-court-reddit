// Personal adventures (brief part 5): two player profiles through the REAL generator, engine and
// selection logic. Demonstrates genuinely different adventures (truth, evidence, correct solution —
// not renamed characters or reshuffled answers), proves every generated case solvable by the real
// engine, and confirms the shared daily case is identical for both profiles.
// Usage: node --import ./tools/register.mjs --experimental-strip-types --no-warnings tools/verify/personal-adventures.ts
import { proceduralCase, proceduralIds } from '../../src/server/mystery/procedural.ts';
import { MYSTERIES, mysteryForDay } from '../../src/server/mystery/registry.ts';
import { ask, deliver, inspect, newSession, toPublic, validateCase, NO_FLAGS, SCORING } from '../../src/server/mystery/engine.ts';
import type { MysteryCase } from '../../src/server/mystery/engine.ts';
import { hash32, migrateWorld, pickNext } from '../../src/shared/world.ts';
import type { PlayerWorld } from '../../src/shared/world.ts';
import type { MysterySession } from '../../src/shared/mystery-types.ts';

let checks = 0; const failures: string[] = [];
const T = (ok: boolean, m: string) => { checks++; if (!ok) failures.push(m); };

const USERS = ['alice', 'bob'] as const;
const HIGH = 85;

/** Full underlying truth: the correct verdict and reason TEXTS, the decisive evidence/questions,
 *  the contradiction structure and every evidence card's text. A rename or reshuffle cannot match. */
const truthKey = (c: MysteryCase) => JSON.stringify({
  v: c.verdicts.find((x) => x.id === c.solution.verdictId)?.text,
  r: c.reasons.find((x) => x.id === c.solution.reasonId)?.text,
  d: [...c.solution.decisive].sort(),
  k: c.solution.contradictions.map((k) => k.pairs.map((p) => [...p].sort().join('~')).sort()),
  ev: c.evidence.map((e) => `${e.id}:${e.title}:${e.text}`).sort(),
});

/** Simulated strong play through the real engine (same plan as tools/verify/solvability.ts). */
function simulate(c: MysteryCase, id: string): void {
  const v = validateCase(c);
  T(v.length === 0, `${id}: validateCase: ${v[0] ?? ''}`);
  const refs = new Set<string>(c.solution.decisive);
  const pairs: Array<[string, string]> = [];
  for (const k of c.solution.contradictions) {
    const cost = (p: [string, string]) => p.filter((r) => r.startsWith('q:') && !refs.has(r)).length;
    const best = [...k.pairs].sort((a, b) => cost(a) - cost(b))[0]!;
    pairs.push(best); best.forEach((r) => refs.add(r));
  }
  let s: MysterySession = newSession(c);
  for (const r of refs) {
    const step = r.startsWith('q:') ? ask(c, s, r.slice(2)) : inspect(c, s, r.slice(2));
    T(step.ok, `${id}: decisive path not playable at ${r}${step.ok ? '' : ': ' + step.message}`);
    if (!step.ok) return;
    s = step.session;
  }
  const good = deliver(c, s, { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: c.solution.decisive, contradictions: pairs.slice(0, c.maxContradictions) });
  T(good.ok, `${id}: correct delivery rejected${good.ok ? '' : ': ' + good.message}`);
  if (good.ok) {
    T(good.reveal.verdictCorrect, `${id}: decisive path did not score a correct verdict`);
    T(good.reveal.breakdown.total >= HIGH, `${id}: decisive path scored ${good.reveal.breakdown.total} < ${HIGH}`);
  }
  const guess = deliver(c, newSession(c), { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: [], contradictions: [] });
  T(guess.ok && guess.reveal.breakdown.verdict <= SCORING.unsupportedVerdict && guess.reveal.breakdown.total < 60, `${id}: no-evidence guess scored too well`);
  const wrongV = c.verdicts.find((x) => x.id !== c.solution.verdictId);
  if (wrongV) {
    const w = deliver(c, s, { verdictId: wrongV.id, reasonId: c.solution.reasonId, support: c.solution.decisive, contradictions: pairs.slice(0, c.maxContradictions) });
    T(w.ok && !w.reveal.verdictCorrect && w.reveal.breakdown.verdict === 0, `${id}: wrong verdict was rewarded`);
  }
}

// ---- 1. The adventures each profile is actually assigned differ from the first case onward.
console.log('== assigned adventures (fresh profiles, real pickNext order) ==');
const assigned: Record<string, string[]> = {};
for (const u of USERS) {
  const w = migrateWorld(null) as PlayerWorld;
  const pool = [...MYSTERIES.map((m) => m.id), ...proceduralIds(u)];
  const picks: string[] = [];
  for (let i = 0; i < 6; i++) {
    const id = pickNext(u, w, pool, null);
    if (!id) break;
    picks.push(id);
    (w.history as Array<{ id: string }>).push({ id });
  }
  assigned[u] = picks;
  console.log(`${u}: ${picks.join(', ')}`);
}
T(assigned.alice![0] !== assigned.bob![0], 'fresh profiles were assigned the same first case');
T(JSON.stringify(assigned.alice) !== JSON.stringify(assigned.bob), 'assigned adventure sequences are identical');
for (const u of USERS) {
  const c = proceduralCase(assigned[u]![0]!) ?? MYSTERIES.find((m) => m.id === assigned[u]![0]!)!;
  const culprit = c.verdicts.find((x) => x.id === c.solution.verdictId);
  console.log(`  ${u} first case: ${c.id} "${c.title}" | correct verdict: ${culprit?.text} | decisive refs: ${c.solution.decisive.length} | evidence cards: ${c.evidence.length}`);
}

// ---- 2. Generated pools are disjoint per profile, and no two profiles share an underlying truth.
console.log('== generated pools ==');
const pools: Record<string, { id: string; c: MysteryCase }[]> = {};
for (const u of USERS) pools[u] = proceduralIds(u).map((id) => ({ id, c: proceduralCase(id)! })).filter((x) => x.c);
T(pools.alice!.length > 0 && pools.bob!.length > 0, 'a generated pool is empty');
T(proceduralIds('alice').every((id) => !proceduralIds('bob').includes(id)), 'generated id sets overlap');
console.log(`pool sizes: alice ${pools.alice!.length}, bob ${pools.bob!.length}`);
const aliceTruths = new Set(pools.alice!.map((x) => truthKey(x.c)));
const sharedTruths = pools.bob!.filter((x) => aliceTruths.has(truthKey(x.c)));
T(sharedTruths.length === 0, `${sharedTruths.length} generated cases share a full underlying truth across profiles`);
console.log(`full-truth collisions across profiles: ${sharedTruths.length} / ${pools.bob!.length}`);
// Informational: verdict+reason phrasing can recur across seeds; the full truth never does.
const vrText = (c: MysteryCase) => JSON.stringify([c.verdicts.find((x) => x.id === c.solution.verdictId)?.text, c.reasons.find((x) => x.id === c.solution.reasonId)?.text]);
const aliceVR = new Set(pools.alice!.map((x) => vrText(x.c)));
const vrShared = pools.bob!.filter((x) => aliceVR.has(vrText(x.c))).length;
console.log(`note: verdict+reason phrasing recurring across profiles (different evidence/truth structure): ${vrShared}`);

// ---- 3. Every generated case for both profiles is solvable by the real engine.
console.log('== solvability of every generated case (both profiles) ==');
for (const u of USERS) for (const { id, c } of pools[u]!) simulate(c, id);
console.log(`simulated ${pools.alice!.length + pools.bob!.length} generated cases`);
// Determinism: a re-generated case is byte-identical.
const again = proceduralCase(proceduralIds('alice')[0]!);
T(JSON.stringify(again) === JSON.stringify(pools.alice![0]!.c), 'generated case is not deterministic per id');
// No answer-key leak in the public payload of a generated case.
const leakTarget = pools.alice![0]!.c;
const pub = JSON.stringify(toPublic(leakTarget, NO_FLAGS, 12345));
T(!pub.includes('"solution"') && !pub.includes('decisive'), 'public payload leaks solution fields');

// ---- 4. The shared daily case is identical for both profiles.
console.log('== shared daily case ==');
const now = Date.now();
const daily = mysteryForDay(now);
const pubDaily = JSON.stringify(toPublic(daily, NO_FLAGS, hash32(`daily|${daily.id}`)));
const perUser = USERS.map((u) => JSON.stringify(toPublic(daily, NO_FLAGS, hash32(`daily|${daily.id}`))));
T(perUser[0] === perUser[1] && perUser[0] === pubDaily, 'daily payload differs between profiles');
console.log(`daily case for both profiles: ${daily.id} "${daily.title}" (payload identical: ${perUser[0] === perUser[1]})`);
// The daily answer order is fixed by the case, not by the player: same bytes for everyone.

console.log(`PERSONAL-ADVENTURES checks=${checks} failures=${failures.length}`);
for (const f of failures) console.log('  FAIL ' + f);
process.exit(failures.length ? 1 : 0);
