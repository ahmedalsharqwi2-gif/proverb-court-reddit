import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, publicSpec } from './puzzles-v3.ts';
import type { ConfrontKey, InnKey, PuzzleKey, ScaleKey } from './puzzles-v3.ts';
import scale from '../server/mystery/puzzles-v3/scale.json' with { type: 'json' };
import inn from '../server/mystery/puzzles-v3/inn.json' with { type: 'json' };
import confront from '../server/mystery/puzzles-v3/confront.json' with { type: 'json' };
import c122 from '../server/mystery/campaign/mystery-122.json' with { type: 'json' };
import cs104 from '../server/mystery/campaign/mystery-s1-04.json' with { type: 'json' };
import cs107 from '../server/mystery/campaign/mystery-s1-07.json' with { type: 'json' };

const S = scale as unknown as ScaleKey;
const I = inn as unknown as InnKey;
const C = confront as unknown as ConfrontKey;
const keys: PuzzleKey[] = [S, I, C];

test('public specs never contain answer material', () => {
  const ps = JSON.stringify(publicSpec(S));
  assert.ok(!ps.includes('mass') && !ps.includes('"answer"') && !ps.includes('431'));
  const pi = JSON.stringify(publicSpec(I));
  assert.ok(!pi.includes('canOpen') && !pi.includes('grants') && !pi.includes('finding'));
  const pc = JSON.stringify(publicSpec(C));
  assert.ok(!pc.includes('cracks') && !pc.includes('deflect') && !pc.includes('summary') && !pc.includes('finding'));
  for (const k of keys) assert.ok(!JSON.stringify(publicSpec(k)).includes(k.finding.detail));
});

test('every malformed answer is rejected without throwing', () => {
  const bad = [undefined, null, 5, 'x', [], {}, { pick: 3 }, { weigh: {} }, { canOpen: [] }, { challenges: 'x' }, { challenges: [] }];
  for (const k of keys) for (const b of bad) {
    const r = check(k, b);
    assert.equal(r.correct, false);
  }
});

// scale
test('scale: balance reports tilt from hidden masses and rejects bad loads', () => {
  const t = (l: string[], r: string[]) => (check(S, { weigh: { left: l, right: r } }).detail as { tilt: string }).tilt;
  assert.equal(t(['stall-1'], ['ref-1']), 'level');
  assert.equal(t(['stall-4'], ['ref-4']), 'left');
  assert.equal(t(['ref-4'], ['stall-4']), 'right');
  assert.equal(t(['stall-1', 'stall-2'], ['ref-1', 'ref-2']), 'level');
  assert.equal(check(S, { weigh: { left: ['stall-1'], right: ['stall-1'] } }).detail && (check(S, { weigh: { left: ['stall-1'], right: ['stall-1'] } }).detail as { malformed?: boolean }).malformed, true);
  assert.equal(check(S, { weigh: { left: ['nope'], right: [] } }).correct, false);
  assert.equal(check(S, { weigh: { left: [], right: [] } }).correct, false);
});
test('scale: correct and incorrect picks', () => {
  assert.equal(check(S, { pick: 'stall-4' }).correct, true);
  for (const p of ['stall-1', 'stall-2', 'stall-8', 'ref-4']) assert.equal(check(S, { pick: p }).correct, false);
  assert.ok(!JSON.stringify(check(S, { pick: 'stall-2' })).includes('stall-4'));
  for (const it of S.items.filter((i) => i.side === 'stall' && i.id !== S.answer)) {
    const ref = S.items.find((i) => i.side === 'ref' && i.stamp === it.stamp)!;
    assert.equal(it.mass, ref.mass);
  }
});

// inn
const innAns = (o: Record<string, boolean>) => ({ canOpen: o });
test('inn: correct, wrong and partial answers', () => {
  assert.equal(check(I, innAns({ wren: false, mara: false, dunn: true, davin: false })).correct, true);
  assert.equal(check(I, innAns({ wren: false, mara: false, dunn: false, davin: false })).correct, false);
  const r = check(I, innAns({ wren: true, mara: false, dunn: true, davin: false }));
  assert.equal(r.correct, false);
  assert.ok(!/dunn|wren/i.test(r.message ?? ''));
  assert.equal(check(I, innAns({ wren: false, mara: false, dunn: true })).correct, false);
  assert.equal(check(I, innAns({ wren: false, mara: false, dunn: 'yes' as unknown as boolean, davin: false })).correct, false);
  assert.equal(check(I, { canOpen: { wren: false, mara: false, dunn: true, davin: false, extra: true } }).correct, false);
});
test('inn: records are verbatim from the case evidence', () => {
  const ev = new Map(cs104.evidence.map((e) => [e.id, e.detail]));
  for (const r of I.records) assert.ok(ev.get(r.evidence)!.includes(r.text), r.id);
});

// confront
const ch = (statement: string, evidence: string) => ({ statement, evidence });
test('confront: correct run breaks both claims', () => {
  const r = check(C, { challenges: [ch('pryce-copy', 'roster'), ch('pryce-ink', 'inkbook')] });
  assert.equal(r.correct, true);
  const reps = (r.detail as { replies: Array<{ state: string }> }).replies;
  assert.deepEqual(reps.map((x) => x.state), ['cracks', 'cracks']);
});
test('confront: wrong or partial evidence never solves; replies depend on evidence', () => {
  const only = check(C, { challenges: [ch('pryce-copy', 'roster')] });
  assert.equal(only.correct, false);
  const wrong = check(C, { challenges: [ch('pryce-copy', 'inkbook'), ch('pryce-ink', 'roster'), ch('pryce-hand', 'oathbook')] });
  assert.equal(wrong.correct, false);
  const reps = (wrong.detail as { replies: Array<{ state: string; line: string }> }).replies;
  assert.ok(reps.every((x) => x.state === 'holds'));
  const mid = check(C, { challenges: [ch('pryce-copy', 'orderB')] }).detail as { replies: Array<{ state: string }> };
  assert.equal(mid.replies[0]!.state, 'wavers');
  const a = check(C, { challenges: [ch('pryce-copy', 'roster')] }).detail as { replies: Array<{ line: string }> };
  const b = check(C, { challenges: [ch('pryce-ink', 'inkbook')] }).detail as { replies: Array<{ line: string }> };
  assert.notEqual(a.replies[0]!.line, b.replies[0]!.line);
  assert.equal(check(C, { challenges: [ch('nope', 'roster')] }).correct, false);
  assert.equal(check(C, { challenges: [ch('pryce-copy', 'seal7')] }).correct, false);
});
test('confront: every reply line is an existing case answer or the one neutral hold line', () => {
  const answers = new Set(cs107.questions.map((q) => q.answer));
  const ev = new Map(cs107.evidence.map((e) => [e.id, e]));
  for (const s of C.statements) { assert.ok(answers.has(s.answer)); assert.equal(cs107.questions.find((q) => q.id === s.id)!.text, s.text); }
  for (const k of C.cracks) { assert.ok(answers.has(k.deflectLine)); assert.ok(cs107.solution.contradictions.some((x) => x.summary === k.summary)); }
  for (const p of C.partial) assert.ok(answers.has(p.line));
  for (const e of C.evidenceList) { assert.equal(ev.get(e.id)!.title, e.title); assert.equal(ev.get(e.id)!.glance, e.glance); }
  assert.equal(C.holdLine, 'That does not answer what I said.');
});

test('scale answer key matches the case: stamped weights, one drilled and filled', () => {
  assert.ok(c122.evidence.find((e) => e.id === 'weights')!.detail.includes('drilled and filled'));
  assert.ok(S.finding.detail.includes(c122.evidence.find((e) => e.id === 'weights')!.detail));
});
test('findings carry title, glance and detail and no provider names', () => {
  for (const k of keys) {
    assert.ok(k.finding.title && k.finding.glance && k.finding.detail);
    assert.ok(!/openai|anthropic|claude|gpt|gemini|chatgpt/i.test(JSON.stringify(k)));
  }
});
