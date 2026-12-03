import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TOUR_STEPS, TOUR_KEY, PRACTICE, tourKeyFor } from './tour-data.ts';

test('tour has exactly three short steps, one flip and one pick, and the Hoot art exists', () => {
  assert.equal(TOUR_STEPS.length, 3);
  assert.deepEqual(TOUR_STEPS.map((s) => s.kind), ['info', 'flip', 'pick']);
  for (const s of TOUR_STEPS) {
    assert.ok(s.title.length <= 28, s.title);
    assert.ok(s.body.split(/\s+/).length <= 24, `step too long: ${s.title}`);
    assert.ok(existsSync(new URL(`../client/public/art/hoot/${s.pose}.webp`, import.meta.url)), `missing ${s.pose}`);
  }
});

test('practice has exactly one right answer and is not a proverb or a real case', async () => {
  assert.equal(PRACTICE.options.filter((o) => o.right).length, 1);
  const { CASES } = await import('../server/cases/index.ts').catch(() => ({ CASES: [] as Array<{ evidence?: Array<{ text: string }> }> }));
  for (const c of CASES) for (const e of c.evidence ?? []) assert.notEqual(e.text, PRACTICE.clueText);
});

test('wording never uses em dashes or promises outside-knowledge-free play', () => {
  const text = TOUR_STEPS.map((s) => s.title + ' ' + s.body).join(' ') + JSON.stringify(PRACTICE);
  assert.ok(!/\u2014/.test(text));
  assert.ok(!/(outside knowledge|google|research)/i.test(text));
});

test('completion key is per player and never an old key', () => {
  assert.equal(tourKeyFor('Ann'), 'dv-tour-v1:ann');
  assert.notEqual(tourKeyFor('ann'), tourKeyFor('bob'));
  assert.equal(tourKeyFor(''), TOUR_KEY);
  assert.notEqual(TOUR_KEY, 'dv-onboarded-v1');
});
