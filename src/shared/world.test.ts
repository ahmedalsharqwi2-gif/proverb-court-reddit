import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyWorld, hash32, migrateWorld, pickNext, seedFor, tierFor, WORLD_VERSION, mapOf } from './world.ts';
import type { CaseRecord } from './world.ts';

const pool = Array.from({ length: 12 }, (_, i) => `c${i}`);
const rec = (id: string, score: number): CaseRecord => ({ id, seed: 1, tier: 'standard', score, verdictCorrect: score > 50, at: '2026-12-01' });

test('seed is deterministic and per user/case/attempt', () => {
  assert.equal(seedFor('a', 'c1', 0), seedFor('a', 'c1', 0));
  assert.notEqual(seedFor('a', 'c1', 0), seedFor('b', 'c1', 0));
  assert.notEqual(seedFor('a', 'c1', 0), seedFor('a', 'c1', 1));
  assert.equal(hash32('x'), hash32('x'));
});
test('pickNext never repeats a finished case and is stable', () => {
  for (const u of ['u1', 'u2', 'u3']) {
    const w = emptyWorld(); const seen = new Set<string>();
    for (let i = 0; i < pool.length; i++) {
      const id = pickNext(u, w, pool)!; assert.equal(id, pickNext(u, w, pool)); assert.ok(!seen.has(id)); seen.add(id);
      w.history.push(rec(id, 70));
    }
    assert.equal(pickNext(u, w, pool), null);
  }
});
test('different players get different orders', () => {
  const order = (u: string) => { const w = emptyWorld(); const o: string[] = []; for (let i = 0; i < 6; i++) { const id = pickNext(u, w, pool)!; o.push(id); w.history.push(rec(id, 70)); } return o.join(); };
  assert.equal(new Set(['a', 'b', 'c', 'd', 'e'].map(order)).size >= 4, true);
});
test('tier rule is transparent and bounded', () => {
  assert.equal(tierFor([]), 'standard');
  assert.equal(tierFor([rec('a', 90), rec('b', 95)]), 'sharp');
  assert.equal(tierFor([rec('a', 30), rec('b', 40)]), 'gentle');
  assert.equal(tierFor([rec('a', 90), rec('b', 40), rec('c', 70)]), 'standard');
});
test('migration keeps progress and survives garbage', () => {
  const old = { spec: 'judge', history: [rec('c1', 80)], flags: { helpedKarim: true }, junk: 1 };
  const m = migrateWorld(old);
  assert.equal(m.v, WORLD_VERSION); assert.equal(m.spec, 'judge'); assert.equal(m.history.length, 1); assert.equal(m.flags.helpedKarim, true);
  assert.deepEqual(migrateWorld('nope'), emptyWorld()); assert.equal(migrateWorld({ spec: 'wizard' }).spec, null);
});

test('map: districts open with progress, explorer one earlier, deterministic, every case placed once', () => {
  const h = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `c${i}` }));
  const m0 = mapOf(h(0), null); assert.deepEqual(m0.filter((d) => d.open).map((d) => d.id), ['spice_lane']);
  assert.equal(mapOf(h(2), null).filter((d) => d.open).length, 2);
  assert.equal(mapOf(h(3), 'explorer').filter((d) => d.open).length, 3); assert.equal(mapOf(h(3), null).filter((d) => d.open).length, 2);
  const m = mapOf(h(9), null); assert.equal(m.reduce((a, d) => a + d.cases.length, 0), 9);
  assert.deepEqual(m, mapOf(h(9), null));
  m.forEach((d) => d.cases.length && assert.ok(d.open));
});
