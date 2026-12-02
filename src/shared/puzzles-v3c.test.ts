import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setSpecs, publicSpec, check, finding } from './puzzles-v3c.ts';
import type { BoardSpec } from './puzzles-v3c.ts';

const load = (n: string) => JSON.parse(readFileSync(new URL(`../server/mystery/puzzles-v3/${n}.json`, import.meta.url), 'utf8')) as BoardSpec;
const board = load('board');
setSpecs({ board });
const camp = (id: string) => JSON.parse(readFileSync(new URL(`../server/mystery/campaign/${id}.json`, import.meta.url), 'utf8'));

const solvedPin = (): Record<string, string> => {
  const pin: Record<string, string> = {};
  for (const c of board.cards) if (c.strand !== 'none') pin[c.id] = c.strand;
  return pin;
};

test('board: the full correct board is accepted and reveals the finding', () => {
  const r = check('board', { pin: solvedPin() });
  assert.equal(r.correct, true);
  assert.equal(r.detail, board.finding.detail);
});

test('board: wrong answers name the kind of mistake, never the full solution', () => {
  // an honest record pinned
  const withHonest = { ...solvedPin(), roster: 'who' };
  let r = check('board', { pin: withHonest });
  assert.equal(r.correct, false);
  assert.match(r.message!, /honest record/);
  // a misplaced record: the message names the questions, not the record
  const mis = solvedPin(); mis.debtnote = 'how';
  r = check('board', { pin: mis });
  assert.equal(r.correct, false);
  assert.match(r.message!, /How it was done/);
  assert.match(r.message!, /Why it was done/);
  assert.ok(!/debt note|Thorne owes/i.test(r.message!));
  // records left on the table
  const partial = solvedPin(); delete partial.punch; delete partial.wages;
  r = check('board', { pin: partial });
  assert.equal(r.correct, false);
  assert.match(r.message!, /not complete/);
  assert.match(r.message!, /2 records/);
  // an empty board
  r = check('board', { pin: {} });
  assert.equal(r.correct, false);
  assert.match(r.message!, /16 records/);
  // a fully wrong board never comes back correct
  const allWhy = Object.fromEntries(board.cards.map((c) => [c.id, 'why']));
  assert.equal(check('board', { pin: allWhy }).correct, false);
});

test('board: every malformed answer is rejected without throwing', () => {
  const bad = [null, undefined, 'x', 5, [], {}, { pin: 'why' }, { pin: [] }, { pin: { nope: 'why' } }, { pin: { debtnote: 'nowhere' } }, { pin: { debtnote: 3 } }, { pin: { debtnote: null } }, { pin: { __proto__: 'why' } }];
  for (const b of bad) {
    const r = check('board', b);
    assert.equal(r.correct, false, JSON.stringify(b));
  }
});

test('unknown key is rejected, never throws', () => {
  for (const k of ['nope', null, undefined, 3, '__proto__']) { assert.equal(check(k, { pin: {} }).correct, false); assert.equal(publicSpec(k), null); }
});

test('the answer is not in the public spec', () => {
  const s = JSON.stringify(publicSpec('board'));
  assert.ok(!/"strand"/.test(s));
  assert.ok(!/"none"/.test(s));
  assert.ok(!s.includes(board.finding.detail));
  const p = publicSpec('board')!;
  assert.equal(p.cards.length, board.cards.length);
  assert.notDeepEqual(p.cards.map((c) => c.id), board.cards.map((c) => c.id)); // shuffled
  for (const c of p.cards) assert.ok(!('strand' in c), c.id);
});

test('content traces to the campaign case JSON (no new facts, truths unchanged)', () => {
  const seenCases = new Set<string>();
  for (const c of board.cards) {
    seenCases.add(c.caseId);
    const d = camp(c.caseId);
    const ev = d.evidence.find((e: { id: string }) => e.id === c.id);
    assert.ok(ev, `${c.caseId} has no evidence ${c.id}`);
    assert.equal(c.title, ev.title);
    assert.equal(c.glance, ev.glance);
    assert.equal(c.text, ev.detail);
    assert.equal(c.caseTitle, d.title);
  }
  // the board connects all eight investigations
  assert.deepEqual([...seenCases].sort(), ['mystery-117', 'mystery-122', 'mystery-s1-02', 'mystery-s1-03', 'mystery-s1-04', 'mystery-s1-05', 'mystery-s1-07', 'mystery-s1-08']);
  // the finding is the case 8 truth, verbatim
  assert.equal(board.finding.detail, camp('mystery-s1-08').solution.truth);
  // every strand is used, and the honest records stay unpinned in the solution
  const strands = new Set(board.cards.map((c) => c.strand));
  assert.deepEqual([...strands].sort(), ['how', 'none', 'planned', 'who', 'why']);
  for (const s of board.strands) assert.ok(board.cards.some((c) => c.strand === s.id), s.id);
});

test('finding and hints carry no provider names', () => {
  const f = finding('board')!;
  for (const x of [f.title, f.glance, f.detail, ...board.hints]) assert.ok(typeof x === 'string' && x.length > 10);
  assert.ok(!/openai|anthropic|claude|gpt|gemini|chatgpt/i.test(JSON.stringify(board)));
});
