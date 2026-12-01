import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDelivery, emptyProfile, rankFor } from './progress.ts';
const d = { total: 100, verdictCorrect: true, contradictionsFound: 2, contradictionsTotal: 2, questionsUsed: 3, stamp: 'arabic-rope' };
test('ranks follow XP thresholds', () => {
  assert.equal(rankFor(0).rank.name, 'Court Trainee'); assert.equal(rankFor(99).rank.id, 'trainee');
  assert.equal(rankFor(100).rank.id, 'junior'); assert.equal(rankFor(2500).next, null);
});
test('first perfect delivery grants stamp and achievements', () => {
  const r = applyDelivery(emptyProfile(), d, '2026-12-01');
  assert.deepEqual(r.newAchievements.sort(), ['clean-sheet', 'economy', 'first-case', 'sharp-eye']);
  assert.equal(r.newStamp, 'arabic-rope'); assert.equal(r.profile.xp, 100); assert.equal(r.profile.streak, 1);
});
test('wrong verdict gives no stamp; same stamp is never duplicated', () => {
  const a = applyDelivery(emptyProfile(), { ...d, verdictCorrect: false, total: 30 }, '2026-12-01');
  assert.equal(a.newStamp, null);
  const b = applyDelivery(applyDelivery(emptyProfile(), d, '2026-12-01').profile, d, '2026-12-02');
  assert.equal(b.newStamp, null); assert.equal(b.profile.stamps.length, 1); assert.equal(b.profile.streak, 2);
});
test('streak resets after a gap and same-day play does not inflate it', () => {
  let p = applyDelivery(emptyProfile(), d, '2026-12-01').profile;
  p = applyDelivery(p, d, '2026-12-01').profile; assert.equal(p.streak, 1);
  p = applyDelivery(p, d, '2026-12-04').profile; assert.equal(p.streak, 1); assert.equal(p.bestStreak, 1);
  p = applyDelivery(p, d, '2026-12-05').profile; p = applyDelivery(p, d, '2026-12-06').profile; assert.equal(p.streak, 3);
  assert.ok(p.achievements.includes('three-days'));
});
