import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findHint, hintId, poseFor, shareTextFor, withHintSeen } from './hoot-hints.ts';
import type { HootContent, HootState } from './hoot-types.ts';

const C = JSON.parse(readFileSync(new URL('../server/mystery/hoot/content.json', import.meta.url), 'utf8')) as HootContent;
const empty: HootState = { seenHints: [], choice: null, achievements: [] };

test('findHint resolves every content line and returns undefined for hintless cases', () => {
  for (const h of C.hintLines) assert.equal(findHint(C.hintLines, h.case, h.where), h);
  assert.equal(findHint(C.hintLines, 'mystery-s1-01', 'intro'), undefined);
});
test('every expression maps to one of the four Muse poses', () => {
  for (const h of C.hintLines) assert.match(poseFor(h.expression), /^(smile|sad|regretful|resolute)$/);
});
test('withHintSeen records valid ids once, rejects invalid, never mutates', () => {
  const id = hintId('mystery-s1-02', 'intro');
  const a = withHintSeen(empty, C.hintLines, id);
  assert.deepEqual(a.state.seenHints, [id]); assert.deepEqual(empty.seenHints, []);
  const b = withHintSeen(a.state, C.hintLines, id);
  assert.equal(b.state, a.state);
  for (const bad of ['nope:intro', 'mystery-s1-02:middle', 42, null, 'mystery-s1-01:intro']) assert.equal(withHintSeen(empty, C.hintLines, bad).ok, false);
});
test('share texts are verbatim, fill only [score], and stay spoiler-free', () => {
  assert.equal(shareTextFor(C.shareTexts, 'share-perfect'), C.shareTexts.find((t) => t.id === 'share-perfect')!.text);
  assert.match(shareTextFor(C.shareTexts, 'share-daily', 87.4)!, /Score: 87\./);
  assert.equal(shareTextFor(C.shareTexts, 'share-daily'), null);
  assert.equal(shareTextFor(C.shareTexts, 'share-daily', 999)!.includes('100'), true);
  assert.equal(shareTextFor(C.shareTexts, 'nope'), null);
  for (const t of C.shareTexts) assert.doesNotMatch(t.text, /thorne|mentor|pupil|confession/i);
});
test('no hint line names Thorne', () => {
  for (const h of C.hintLines) assert.doesNotMatch(h.line, /thorne/i);
});
