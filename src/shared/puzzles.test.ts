import test from 'node:test';
import assert from 'node:assert/strict';
import { hash32, makeLock, lockCheck, lockPublic, lockHash, compareCheck, comparePublic, timelineCheck, timelinePublic } from './puzzles.ts';
import type { CompareSpec, TimelineSpec } from './puzzles.ts';

const hints = ['nudge', 'narrower', 'look at the ledger dates'];
const lock = makeLock('syn-lock-1', 'SYNTHETIC test lock', hints, 'Four digits', '4071');
const cmp: CompareSpec = { id: 'syn-cmp-1', purpose: 'SYNTHETIC', hints, a: ['one', 'two', 'three', 'four'], b: ['one', 'too', 'three', 'for'], differences: [1, 3] };
const tl: TimelineSpec = { id: 'syn-tl-1', purpose: 'SYNTHETIC', hints, events: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }, { id: 'd', text: 'D' }], order: ['a', 'b', 'c', 'd'] };

test('hash32 matches known FNV-1a vectors', () => {
  assert.equal(hash32(''), 0x811c9dc5);
  assert.equal(hash32('a'), 0xe40c292c);
  assert.equal(hash32('foobar'), 0xbf9cf968);
});

test('lock: correct, wrong, malformed', () => {
  assert.deepEqual(lockCheck(lock, '4071'), { correct: true, malformed: false });
  assert.deepEqual(lockCheck(lock, '4072'), { correct: false, malformed: false });
  for (const bad of ['407', '40711', 'abcd', '40 1', '', null, undefined, 4071, ['4071'], '-071'])
    assert.deepEqual(lockCheck(lock, bad), { correct: false, malformed: true }, String(bad));
});
test('lock: leading zeros kept, hash is per-id', () => {
  const z = makeLock('syn-z', 'p', hints, 'h', '0042');
  assert.equal(lockCheck(z, '0042').correct, true);
  assert.equal(lockCheck(z, '42').malformed, true);
  assert.notEqual(lockHash('x', '1234'), lockHash('y', '1234'));
});
test('lock publicSpec never contains the answer or hash', () => {
  const pub = lockPublic(lock);
  const s = JSON.stringify(pub);
  assert.ok(!('answerHash' in pub));
  assert.ok(!s.includes('4071'));
  assert.ok(!s.includes(lock.answerHash));
  assert.equal(pub.digits, 4);
});

test('compare: correct, partial, wrong, extra, malformed', () => {
  assert.deepEqual(compareCheck(cmp, [3, 1]), { correct: true, missed: [], wrong: [] });
  assert.deepEqual(compareCheck(cmp, [1]), { correct: false, missed: [3], wrong: [] });
  assert.deepEqual(compareCheck(cmp, [1, 2, 3]), { correct: false, missed: [], wrong: [2] });
  assert.deepEqual(compareCheck(cmp, [0]), { correct: false, missed: [1, 3], wrong: [0] });
  assert.deepEqual(compareCheck(cmp, []), { correct: false, missed: [1, 3], wrong: [] });
  assert.deepEqual(compareCheck(cmp, [1, 1, 3, 3]), { correct: true, missed: [], wrong: [] });
});
test('compare: malformed input never passes', () => {
  assert.equal(compareCheck(cmp, 'nope').correct, false);
  assert.equal(compareCheck(cmp, null).correct, false);
  assert.deepEqual(compareCheck(cmp, [1, 3, 99]), { correct: false, missed: [], wrong: [99] });
  assert.deepEqual(compareCheck(cmp, [1, 3, -1]), { correct: false, missed: [], wrong: [-1] });
  assert.equal(compareCheck(cmp, [1, 3, 1.5]).correct, false);
  assert.equal(compareCheck(cmp, [1, 3, '2' as unknown as number]).correct, true); // non-numbers are ignored, not counted
});
test('compare publicSpec hides differences', () => {
  const pub = comparePublic(cmp);
  assert.ok(!('differences' in pub));
  assert.ok(!JSON.stringify(pub).includes('differences'));
  assert.deepEqual(pub.a, cmp.a);
});

test('timeline: correct, wrong, partial, malformed', () => {
  assert.deepEqual(timelineCheck(tl, ['a', 'b', 'c', 'd']), { correct: true, firstWrongIndex: -1 });
  assert.deepEqual(timelineCheck(tl, ['a', 'b', 'd', 'c']), { correct: false, firstWrongIndex: 2 });
  assert.deepEqual(timelineCheck(tl, ['b', 'a', 'c', 'd']), { correct: false, firstWrongIndex: 0 });
  assert.deepEqual(timelineCheck(tl, ['a', 'b']), { correct: false, firstWrongIndex: 2 });
  assert.deepEqual(timelineCheck(tl, ['a', 'b', 'c', 'd', 'e']), { correct: false, firstWrongIndex: 4 });
  assert.deepEqual(timelineCheck(tl, 'abcd'), { correct: false, firstWrongIndex: 0 });
  assert.deepEqual(timelineCheck(tl, undefined), { correct: false, firstWrongIndex: 0 });
  assert.equal(timelineCheck(tl, ['a', 'a', 'a', 'a']).correct, false);
});
test('timeline publicSpec: deterministic, same events, hides order, not already solved', () => {
  const p1 = timelinePublic(tl, 7), p2 = timelinePublic(tl, 7), p3 = timelinePublic(tl, 8);
  assert.deepEqual(p1, p2);
  assert.deepEqual(p1.events.map((e) => e.id).sort(), ['a', 'b', 'c', 'd']);
  assert.ok(!('order' in p1));
  for (let seed = 0; seed < 200; seed++)
    assert.notDeepEqual(timelinePublic(tl, seed).events.map((e) => e.id), tl.order, `seed ${seed}`);
  assert.ok(p3.events.length === 4);
  assert.deepEqual(timelinePublic(tl, 'user|case|0'), timelinePublic(tl, 'user|case|0'));
  assert.deepEqual(tl.events.map((e) => e.id), ['a', 'b', 'c', 'd'], 'input not mutated');
});
test('every public spec keeps purpose and 3 hints', () => {
  for (const p of [lockPublic(lock), comparePublic(cmp), timelinePublic(tl, 1)]) {
    assert.ok(p.purpose.length > 0);
    assert.equal(p.hints.length, 3);
  }
});
