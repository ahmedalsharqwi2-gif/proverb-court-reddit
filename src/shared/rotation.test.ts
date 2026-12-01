import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPOCH_MS, DAY_MS, caseForDay, computeStreak, dateString, dayIndex } from './rotation.ts';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const CASES = JSON.parse(readFileSync(fileURLToPath(new URL('./cases.json', import.meta.url)), 'utf8')) as DailyCase[];
import type { DailyCase } from './types.ts';

const two: DailyCase[] = [
  { id: 'x', title: 'X', region: 'R', scenario: 's', evidence: [{ title: 't', text: 'x' }], options: [{ id: 'a', text: 'aa', origin: 'o' }], answer: 'a', explanation: 'e', sources: ['s'], difficulty: 1 },
  { id: 'y', title: 'Y', region: 'R', scenario: 's', evidence: [{ title: 't', text: 'x' }], options: [{ id: 'a', text: 'aa', origin: 'o' }], answer: 'a', explanation: 'e', sources: ['s'], difficulty: 1 },
];

test('epoch is 2026-12-01 UTC', () => {
  assert.equal(dateString(EPOCH_MS), '2026-12-01');
});

test('day 0 picks the first case and rotation wraps', () => {
  assert.equal(caseForDay(two, EPOCH_MS).c.id, 'x');
  assert.equal(caseForDay(two, EPOCH_MS + DAY_MS).c.id, 'y');
  assert.equal(caseForDay(two, EPOCH_MS + 2 * DAY_MS).c.id, 'x');
});

test('rotation is stable within a day (UTC reset at midnight)', () => {
  const a = caseForDay(two, EPOCH_MS + DAY_MS + 1000);
  const b = caseForDay(two, EPOCH_MS + 2 * DAY_MS - 1000);
  assert.equal(a.c.id, b.c.id);
  assert.equal(a.date, '2026-12-02');
});

test('days before the epoch wrap without crashing', () => {
  const r = caseForDay(two, EPOCH_MS - DAY_MS);
  assert.equal(r.c.id, 'y');
  assert.equal(dayIndex(EPOCH_MS - DAY_MS), -1);
});

test('streak counts consecutive days ending today', () => {
  const now = EPOCH_MS + 5 * DAY_MS + 3600_000; // 2026-12-06 01:00 UTC
  const dates = new Set(['2026-12-04', '2026-12-05', '2026-12-06']);
  assert.equal(computeStreak(dates, now), 3);
});

test('streak allows today unanswered if yesterday holds', () => {
  const now = EPOCH_MS + 5 * DAY_MS + 3600_000;
  const dates = new Set(['2026-12-04', '2026-12-05']);
  assert.equal(computeStreak(dates, now), 2);
});

test('a gap breaks the streak', () => {
  const now = EPOCH_MS + 5 * DAY_MS + 3600_000;
  const dates = new Set(['2026-12-03', '2026-12-05']);
  assert.equal(computeStreak(dates, now), 1);
});

test('no answers means zero streak', () => {
  assert.equal(computeStreak(new Set(), EPOCH_MS), 0);
});

test('content: at least 30 well-formed sourced cases', () => {
  assert.ok(CASES.length >= 30, `only ${CASES.length} cases`);
  const ids = new Set<string>();
  for (const c of CASES) {
    assert.ok(!ids.has(c.id), `duplicate case id ${c.id}`);
    ids.add(c.id);
    assert.ok(c.title.length > 3 && c.region.length > 1 && c.scenario.length > 40, c.id);
    assert.ok(c.evidence.length >= 2 && c.evidence.length <= 3, c.id);
    assert.equal(c.options.length, 4, c.id);
    const optIds = c.options.map((o) => o.id);
    assert.deepEqual([...optIds].sort(), ['a', 'b', 'c', 'd'], c.id);
    assert.ok(optIds.includes(c.answer), c.id);
    const texts = c.options.map((o) => o.text);
    assert.equal(new Set(texts).size, 4, `duplicate option text in ${c.id}`);
    for (const o of c.options) assert.ok(o.origin.length > 1, `${c.id} option ${o.id} missing origin`);
    assert.ok(c.explanation.length > 60, c.id);
    assert.ok(c.sources.length >= 1 && c.sources.every((s) => s.includes('http') || s.includes('Inwards')), c.id);
    assert.ok([1, 2, 3].includes(c.difficulty), c.id);
  }
  const regions = new Set(CASES.map((c) => c.region));
  assert.ok(regions.size >= 6, `only ${regions.size} regions`);
});

test('content: scenario/evidence never names the answer proverb\'s distinctive Coptic month or place', () => {
  const names = ['touba', 'amshir', 'baramhat', 'babah', 'barmoda', 'bashans', 'baouna', 'abib', 'mesra', 'tout', 'hatour', 'kiahk'];
  for (const c of CASES) {
    const ans = c.options.find((o) => o.id === c.answer)!.text.toLowerCase();
    const clue = (c.scenario + ' ' + c.evidence.map((e) => e.title + ' ' + e.text).join(' ')).toLowerCase();
    for (const n of names) assert.ok(!(ans.includes(n) && clue.includes(n)), `${c.id} leaks ${n}`);
  }
});
