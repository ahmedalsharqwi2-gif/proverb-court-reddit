import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TOUR_STEPS, TOUR_KEY } from './tour-data.ts';

test('tour has exactly three short steps and the Hoot art exists', () => {
  assert.equal(TOUR_STEPS.length, 3);
  for (const s of TOUR_STEPS) {
    assert.ok(s.title.length > 0 && s.title.length <= 28, s.title);
    assert.ok(s.body.split(/\s+/).length <= 24, `step too long: ${s.title}`);
    assert.ok(existsSync(new URL(`../client/public/art/hoot/${s.pose}.webp`, import.meta.url)), `missing ${s.pose}`);
  }
});

test('tour wording promises nothing the game cannot show and never uses em dashes', () => {
  const text = TOUR_STEPS.map((s) => s.title + ' ' + s.body).join(' ');
  assert.ok(!/\u2014/.test(text));
  assert.ok(!/(outside knowledge|google|research)/i.test(text));
});

test('tour storage key is its own (does not touch the investigation onboarding or any server key)', () => {
  assert.equal(TOUR_KEY, 'dv-tour-v1');
  assert.notEqual(TOUR_KEY, 'dv-onboarded-v1');
});
