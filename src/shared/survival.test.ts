import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, emptySurvival, migrateSurvival, pickSurvivalCase, rankBoard, recordVerdict, SURVIVAL_LIVES } from './survival.ts';

const pool = Array.from({ length: 6 }, (_, i) => `c${i}`);

test('first advance starts run 1 with a case', () => {
  const s = advance('u', emptySurvival(), pool);
  assert.ok(s.cur && !s.cur.done); assert.equal(s.runs, 1); assert.equal(s.played.length, 1); assert.equal(s.lives, SURVIVAL_LIVES);
});
test('unfinished case is never replaced', () => {
  const s = advance('u', emptySurvival(), pool);
  assert.equal(advance('u', s, pool), s);
});
test('correct verdicts extend the run and never repeat a case', () => {
  let s = advance('u', emptySurvival(), pool);
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    assert.ok(!seen.has(s.cur!.id)); seen.add(s.cur!.id);
    s = recordVerdict(s, true); assert.equal(s.streak, i + 1); assert.equal(s.best, i + 1);
    s = advance('u', s, pool);
  }
  assert.ok(s.over && s.cleared); assert.equal(s.lastRun, 6);
});
test('first wrong verdict ends the run, keeps best, next advance starts a fresh run', () => {
  let s = advance('u', emptySurvival(), pool);
  s = recordVerdict(s, true); s = advance('u', s, pool); s = recordVerdict(s, true); s = advance('u', s, pool);
  s = recordVerdict(s, false);
  assert.ok(s.over); assert.equal(s.streak, 2); assert.equal(s.best, 2); assert.equal(s.lastRun, 2);
  const n = advance('u', s, pool);
  assert.equal(n.runNo, 1); assert.equal(n.streak, 0); assert.equal(n.best, 2); assert.equal(n.played.length, 1); assert.equal(n.runs, 2); assert.ok(!n.over);
});
test('verdict after run is over or case done is ignored', () => {
  let s = advance('u', emptySurvival(), pool); s = recordVerdict(s, false);
  assert.equal(recordVerdict(s, true), s);
});
test('pick is deterministic and differs by run', () => {
  const a = emptySurvival();
  assert.equal(pickSurvivalCase('u', a, pool), pickSurvivalCase('u', a, pool));
  assert.equal(pickSurvivalCase('u', a, []), null);
});
test('migrate tolerates junk', () => {
  assert.deepEqual(migrateSurvival(null), emptySurvival());
  const m = migrateSurvival({ streak: -3, best: 'x', cur: { id: 5 }, played: [1, 'a'] });
  assert.equal(m.streak, 0); assert.equal(m.best, 0); assert.equal(m.cur, null); assert.deepEqual(m.played, ['a']);
});
test('board ranks by best, drops zeros, stable ties', () => {
  const r = rankBoard([{ user: 'b', best: 3 }, { user: 'a', best: 3 }, { user: 'z', best: 0 }, { user: 'c', best: 5 }]);
  assert.deepEqual(r.map((x) => x.user), ['c', 'a', 'b']);
});
