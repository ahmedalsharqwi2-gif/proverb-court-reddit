import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setSpecs, publicSpec, check, finding } from './puzzles-v3b.ts';

const load = (n: string) => JSON.parse(readFileSync(new URL(`../server/mystery/puzzles-v3/${n}.json`, import.meta.url), 'utf8'));
const docs = load('docs'), marks = load('marks'), seals = load('seals');
setSpecs({ docs, marks, seals });
const camp = (id: string) => JSON.parse(readFileSync(new URL(`../server/mystery/campaign/${id}.json`, import.meta.url), 'utf8'));
const lc = (s: string) => s.toLowerCase();

test('docs: correct, wrong, malformed', () => {
  assert.equal(check('docs', { order: ['f1', 'f2', 'f3'], altered: [1, 2, 3] }).correct, true);
  assert.equal(check('docs', { order: ['f1', 'f2', 'f3'], altered: [3, 2, 1, 1] }).correct, true);
  assert.equal(check('docs', { order: ['f2', 'f1', 'f3'], altered: [1, 2, 3] }).correct, false);
  assert.equal(check('docs', { order: ['f1', 'f2', 'f3'], altered: [1, 2] }).correct, false);
  assert.equal(check('docs', { order: ['f1', 'f2', 'f3'], altered: [0, 1, 2, 3] }).correct, false);
  for (const b of [null, undefined, 'x', 5, [], {}, { order: 'f1', altered: [] }, { order: ['f1'], altered: [9] }, { order: [1], altered: [1] }, { order: ['f1', 'f2', 'f3'], altered: ['1'] }])
    assert.equal(check('docs', b).correct, false);
});
test('marks: correct, wrong, malformed', () => {
  assert.equal(check('marks', 'EIGHT BARRELS UNPAID').correct, true);
  assert.equal(check('marks', '  eight  barrels unpaid ').correct, true);
  const w = check('marks', 'EIGHT BARRELS PAID');
  assert.equal(w.correct, false); assert.match(w.message!, /2 of 3/);
  assert.equal(check('marks', 'EIGHT BARRELS UNPAID!').correct, false);
  for (const b of [null, undefined, 4, ['EIGHT'], {}, '', 'x'.repeat(500)]) assert.equal(check('marks', b).correct, false);
});
test('seals: correct, wrong, malformed', () => {
  assert.equal(check('seals', { differs: [0, 1, 2], disturbed: 'stones' }).correct, true);
  assert.equal(check('seals', { differs: [2, 1, 0], disturbed: 'stones' }).correct, true);
  assert.equal(check('seals', { differs: [0, 1, 2], disturbed: 'map' }).correct, false);
  assert.equal(check('seals', { differs: [0, 1], disturbed: 'stones' }).correct, false);
  assert.equal(check('seals', { differs: [0, 1, 2, 3], disturbed: 'stones' }).correct, false);
  for (const b of [null, undefined, 'stones', 1, {}, { differs: 'x', disturbed: 'stones' }, { differs: [7], disturbed: 'stones' }, { differs: [0, 1, 2] }, { differs: [0, 1, 2], disturbed: 3 }])
    assert.equal(check('seals', b).correct, false);
});
test('unknown key is rejected, never throws', () => {
  for (const k of ['nope', null, undefined, 3, '__proto__']) { assert.equal(check(k, 'x').correct, false); assert.equal(publicSpec(k), null); }
});
test('answers are not in the public spec', () => {
  const s = JSON.stringify(publicSpec('docs'));
  assert.ok(!/answerOrder|altered|finding|detail/.test(s));
  assert.ok(!lc(s).includes('remain the common charge of the city'));
  const p = publicSpec('docs') as { fragments: { id: string }[] };
  assert.notDeepEqual(p.fragments.map((f) => f.id), docs.answerOrder);
  const m = JSON.stringify(publicSpec('marks'));
  assert.ok(!/plaintext|records|finding|detail/.test(m));
  assert.ok(!lc(m).includes('eight barrels unpaid') && !m.includes('UNPAID'));
  const q = JSON.stringify(publicSpec('seals'));
  assert.ok(!/"(differs|disturbed|finding|detail)":/.test(q));
});
test('every key file has finding{title,glance,detail}', () => {
  for (const k of ['docs', 'marks', 'seals'] as const) {
    const f = finding(k)!;
    for (const x of [f.title, f.glance, f.detail]) assert.ok(typeof x === 'string' && x.length > 10);
  }
});
test('content traces to the case JSON (no new facts, solutions unchanged)', () => {
  const c3 = camp('mystery-s1-03');
  assert.deepEqual(docs.answerOrder, c3.fragmentPuzzle.answerOrder);
  assert.deepEqual(docs.fragments, c3.fragmentPuzzle.fragments);
  const sheet = lc(c3.evidence.find((e: { id: string }) => e.id === 'newsheet').detail);
  for (const p of docs.pasted.slice(0, 3)) assert.ok(sheet.includes(lc(p.text)), p.text);
  assert.ok(lc(docs.finding.detail).includes(lc(c3.fragmentPuzzle.plaintext)));
  const c5 = camp('mystery-s1-05');
  assert.deepEqual(marks.table, c5.cipher.table);
  assert.equal(marks.plaintext, c5.cipher.plaintext);
  assert.equal(marks.groups.join(' / '), c5.cipher.ciphertext);
  const c6 = camp('mystery-117');
  const ev = lc(JSON.stringify(c6));
  for (const r of seals.rows) for (const t of [r.map, r.ground]) assert.ok(typeof t === 'string' && t.length > 3);
  for (const w of ['old oak line', 'fresh earth', 'drag marks', 'lichen', 'stone\'s throw', 'fifty years', 'weathered tops']) assert.ok(ev.includes(w), w);
  assert.equal(c6.solution.verdictId, 'rui');
});
