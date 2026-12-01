import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerOffer, decide, emptyStory, leaning, letterFor, migrateStory, playerTitle } from './story.ts';
import { emptyWorld, migrateWorld, pickNext } from './world.ts';

test('one decision per case, counts and relationships persist', () => {
  const a = decide(emptyStory(), 'c1', 'mercy')!;
  assert.equal(a.mercy, 1); assert.equal(a.rel.wafaa, 1); assert.equal(decide(a, 'c1', 'firm'), null);
  assert.equal(leaning(a), 'mercy'); assert.equal(leaning(emptyStory()), 'balanced');
});
test('side quest is offered once, at two matching decisions, and can be declined', () => {
  let s = decide(emptyStory(), 'c1', 'mercy')!; assert.equal(s.offer, null);
  s = decide(s, 'c2', 'mercy')!; assert.equal(s.offer, 'favour');
  const no = answerOffer(s, false); assert.equal(no.kind, null); assert.equal(no.story.offer, null);
  const s3 = decide(no.story, 'c3', 'mercy')!; assert.equal(s3.offer, null, 'not offered twice');
  const yes = answerOffer(s, true); assert.equal(yes.kind, 'favour');
});
test('different paths give different letters and different pools', () => {
  const m = decide(emptyStory(), 'c1', 'mercy')!, f = decide(emptyStory(), 'c1', 'firm')!;
  assert.notEqual(letterFor(m, 'T')!.text, letterFor(f, 'T')!.text); assert.notEqual(letterFor(m, 'T')!.from, letterFor(f, 'T')!.from);
  assert.equal(letterFor(emptyStory(), 'T'), null);
  const pool = ['a1', 'a2', 'a3', 'gen:t:x-1', 'gen:t:x-2', 'gen:t:x-3'];
  const w = emptyWorld();
  assert.ok(!pickNext('u', w, pool, 'curated')!.startsWith('gen:')); assert.ok(pickNext('u', w, pool, 'generated')!.startsWith('gen:'));
});
test('old worlds migrate with an empty story; garbage story is repaired', () => {
  assert.deepEqual(migrateWorld({ spec: 'judge' }).story, emptyStory());
  const g = migrateStory({ mercy: -4, offer: 'x', titles: [1, 'T'], last: { choice: 'zzz' } });
  assert.equal(g.mercy, 0); assert.equal(g.offer, null); assert.deepEqual(g.titles, ['T']); assert.equal(g.last, null); assert.equal(playerTitle(g), 'T');
});
