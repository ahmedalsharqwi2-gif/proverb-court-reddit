import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MYSTERIES } from './registry.ts';
import { toPublic } from './engine.ts';
import { hash32 } from '../../shared/world.ts';

// The correct verdict and reason must not sit in a predictable slot as displayed to players.
const seen = (kind: 'verdicts' | 'reasons') => {
  const n = [0, 0, 0, 0];
  for (const m of MYSTERIES) {
    const p = toPublic(m, undefined, hash32(`daily|${m.id}`));
    const id = kind === 'verdicts' ? m.solution.verdictId : m.solution.reasonId;
    n[p[kind].findIndex((x) => x.id === id)]!++;
  }
  return n;
};

for (const kind of ['verdicts', 'reasons'] as const) {
  test(`displayed ${kind}: the correct one is spread over slots (no slot above 35%)`, () => {
    const n = seen(kind);
    for (const k of n) assert.ok(k / MYSTERIES.length <= 0.35, `${kind} slots ${n.join(',')}`);
    for (const k of n) assert.ok(k > 0, `${kind} slot never correct: ${n.join(',')}`);
  });
}
