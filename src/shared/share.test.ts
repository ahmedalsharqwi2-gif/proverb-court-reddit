import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShare } from './share.ts';

const base = { mode: 'ranked', caseNumber: 12, score: 87, verdictCorrect: true, questionsUsed: 5, questionBudget: 8, rank: 3 } as const;

test('ranked share includes case, score, questions and rank', () => {
  const s = buildShare(base);
  assert.match(s.text, /Case #12 \(Ranked\)/);
  assert.match(s.text, /Score: 87\/100/);
  assert.match(s.text, /Questions: 5\/8/);
  assert.match(s.text, /Rank: #3/);
  assert.equal(s.lines.join('\n'), s.text);
});
test('personal share is labeled practice and never shows a rank', () => {
  const s = buildShare({ ...base, mode: 'personal' });
  assert.match(s.text, /Personal practice/);
  assert.doesNotMatch(s.text, /Rank|Ranked/);
});
test('missed verdict is shown as missed', () => {
  assert.match(buildShare({ ...base, verdictCorrect: false }).text, /Verdict: missed/);
});
test('rank omitted when absent or invalid', () => {
  assert.doesNotMatch(buildShare({ ...base, rank: undefined }).text, /Rank:/);
  assert.doesNotMatch(buildShare({ ...base, rank: 0 }).text, /Rank:/);
  assert.doesNotMatch(buildShare({ ...base, rank: NaN }).text, /Rank:/);
});
test('inputs are clamped and sanitized', () => {
  const s = buildShare({ ...base, score: 250, questionsUsed: 99, questionBudget: 8, caseNumber: -4 });
  assert.match(s.text, /Score: 100\/100/);
  assert.match(s.text, /Questions: 8\/8/);
  assert.match(s.text, /Case #1 /);
  const n = buildShare({ ...base, score: NaN });
  assert.match(n.text, /Score: 0\/100/);
});
test('output is spoiler free: only fixed words and numbers, extra fields ignored', () => {
  const evil = { ...base, culprit: 'Sabri', verdictText: 'the baker did it', evidence: 'receipt' } as unknown as typeof base;
  const s = buildShare(evil);
  assert.doesNotMatch(s.text, /Sabri|baker|receipt/);
  for (const l of s.lines) assert.match(l, /^[A-Za-z0-9 #:\/().,?-]+$/);
});
test('deterministic', () => assert.deepEqual(buildShare(base), buildShare({ ...base })));
