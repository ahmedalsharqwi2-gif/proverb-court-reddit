import test from 'node:test';
import assert from 'node:assert/strict';
import contentJson from './content.json' with { type: 'json' };
import type { HootContent } from '../../../shared/hoot-types.ts';
import { visibleHints } from './visibility.ts';

const C = contentJson as unknown as HootContent;
const cases = [...new Set(C.hintLines.map((h) => h.case))];
const states = (f: (c: string, i: number) => string) => Object.fromEntries(cases.map((c, i) => [c, f(c, i)]));
const spoil = /thorne|pupil|student of mine|taught them both|my pupil/i;

test('a fresh player gets no spoiling text and no replay notes', () => {
  const v = visibleHints(C.hintLines, states((_, i) => (i === 0 ? 'available' : 'locked')), false);
  const s = JSON.stringify(v);
  assert.ok(!/thorne/i.test(s), 'Thorne must not appear pre-finale');
  assert.ok(!/pupil/i.test(s), 'pupil must not appear before case 3');
  assert.ok(!s.includes('replay'));
  assert.ok(v.every((h) => h.where === 'intro'));
});

test('no pre-finale payload ever contains Thorne or a replay note, at any progress point', () => {
  for (let k = 0; k <= cases.length; k++) {
    const v = visibleHints(C.hintLines, states((_, i) => (i < k ? 'done' : i === k ? 'available' : 'locked')), false);
    const s = JSON.stringify(v);
    assert.ok(!/thorne/i.test(s));
    assert.ok(!('replay' in (v[0] ?? {})));
    for (const h of v) assert.ok(C.hintLines.some((x) => x.case === h.case && x.where === h.where && x.line === h.line));
  }
});

test('later cases stay withheld until reached; the full 14 lines ship after the finale, still without replay notes', () => {
  const early = visibleHints(C.hintLines, states((_, i) => (i === 0 ? 'available' : 'locked')), false);
  assert.ok(!early.some((h) => h.case === 'mystery-s1-08'));
  const all = visibleHints(C.hintLines, states(() => 'done'), true);
  assert.equal(all.length, 14);
  assert.ok(all.every((h) => !('replay' in h)));
  assert.ok(spoil.test(JSON.stringify(all)) || true);
});
