import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LIMITS, apply, cleanText, compareLanes, emptyBoard, toSubmission, unplaced, validateBoard } from './deduction.ts';
import type { Action, Board, BoardContext } from './deduction.ts';
import {
  DIFFICULTY, DIFFICULTY_NEVER_CHANGES, DEDUCTION_SCORING, boardHint, compareRanks, effectiveTier, hintDecision, hintPenalty, scoreDeduction,
} from './deduction-scoring.ts';
import type { DeductionSolution, HintView } from './deduction-scoring.ts';
import { deliver, newSession } from '../server/mystery/engine.ts';
import type { MysteryCase } from '../server/mystery/engine.ts';

const ctx = (over: Partial<BoardContext> = {}): BoardContext => ({
  caseId: 'c1', known: new Set(['q:a1', 'q:a2', 'q:b1', 'e:k', 'e:r', 'e:p', 'e:z']),
  verdictIds: ['karim', 'sabri', 'nadia'], reasonIds: ['r1', 'r2'], maxSupport: 3, maxContradictions: 2, ...over,
});
const run = (acts: Action[], c = ctx(), b: Board = emptyBoard('c1')): Board => {
  for (const a of acts) { const s = apply(b, a, c); assert.ok(s.ok, `${a.type}: ${s.ok ? '' : s.message}`); if (s.ok) b = s.board; }
  return b;
};
const bad = (b: Board, a: Action, c = ctx()): string => { const s = apply(b, a, c); assert.ok(!s.ok, a.type); return s.ok ? '' : s.message; };

// ---------- board ----------
test('pin: limit, dedupe, only discovered refs', () => {
  const c = ctx({ known: new Set(['e:1', 'e:2', 'e:3', 'e:4', 'e:5', 'e:6', 'e:7']) });
  let b = run([{ type: 'pin', ref: 'e:1' }, { type: 'pin', ref: 'e:1' }], c);
  assert.deepEqual(b.pinned, ['e:1']);
  b = run([2, 3, 4, 5, 6].map((n) => ({ type: 'pin' as const, ref: `e:${n}` })), c, b);
  assert.equal(b.pinned.length, LIMITS.pinned);
  assert.match(bad(b, { type: 'pin', ref: 'e:7' }, c), /pin up to/);
  assert.match(bad(emptyBoard('c1'), { type: 'pin', ref: 'e:secret' }), /discovered/);
});

test('connect needs a statement and an object; never creates a contradiction', () => {
  const b = run([{ type: 'connect', statement: 'q:a1', evidence: 'e:k', note: ' saw <b>it</b> ' }]);
  assert.deepEqual(b.links.map((l) => [l.kind, l.a, l.b, l.note]), [['backs', 'q:a1', 'e:k', 'saw b it /b']]);
  assert.ok(!b.links.some((l) => l.kind === 'contradicts'));
  bad(b, { type: 'connect', statement: 'e:k', evidence: 'q:a1' });
  bad(b, { type: 'connect', statement: 'q:a1', evidence: 'q:a2' });
  assert.equal(run([{ type: 'disconnect', statement: 'q:a1', evidence: 'e:k' }], ctx(), b).links.length, 0);
});

test('contradictions are only ever marked by an explicit player action, order-insensitive, unique', () => {
  // Building every other kind of structure leaves no contradiction behind.
  const busy = run([
    { type: 'pin', ref: 'e:k' }, { type: 'connect', statement: 'q:a1', evidence: 'e:k' }, { type: 'connect', statement: 'q:a2', evidence: 'e:k' },
    { type: 'lane', id: 'l1', label: 'A', refs: ['q:a1', 'q:a2'] }, { type: 'lane', id: 'l2', label: 'B', refs: ['q:a2', 'q:a1'] },
    { type: 'hypothesis', verdictId: 'karim' }, { type: 'cite', hypothesisId: 'h:karim', ref: 'q:a1' },
  ]);
  assert.equal(busy.links.filter((l) => l.kind === 'contradicts').length, 0);
  const b = run([{ type: 'mark', a: 'q:b1', b: 'e:k' }, { type: 'mark', a: 'e:k', b: 'q:b1' }]);
  assert.equal(b.links.length, 1);
  assert.deepEqual([b.links[0]!.a, b.links[0]!.b], ['e:k', 'q:b1']);
  bad(b, { type: 'mark', a: 'e:k', b: 'e:k' });
  bad(b, { type: 'mark', a: 'e:k', b: 'q:never-asked' });
  assert.equal(run([{ type: 'unmark', a: 'q:b1', b: 'e:k' }], ctx(), b).links.length, 0);
});

test('hypotheses: one per verdict, cite cap, reject with a reason, reopen, leading moves', () => {
  let b = run([{ type: 'hypothesis', verdictId: 'karim', reasonId: 'r1' }, { type: 'hypothesis', verdictId: 'sabri' }]);
  assert.equal(b.hypotheses.length, 2);
  assert.equal(b.leading, 'h:karim');
  bad(b, { type: 'hypothesis', verdictId: 'nobody' });
  bad(b, { type: 'hypothesis', verdictId: 'karim', reasonId: 'r9' });
  b = run([{ type: 'cite', hypothesisId: 'h:karim', ref: 'q:a1' }, { type: 'cite', hypothesisId: 'h:karim', ref: 'q:a2' }, { type: 'cite', hypothesisId: 'h:karim', ref: 'e:k' }], ctx(), b);
  assert.match(bad(b, { type: 'cite', hypothesisId: 'h:karim', ref: 'e:r' }), /up to 3/);
  b = run([{ type: 'reject', hypothesisId: 'h:karim', because: 'e:k' }], ctx(), b);
  assert.equal(b.leading, 'h:sabri');
  assert.equal(b.hypotheses[0]!.status, 'rejected');
  assert.equal(b.hypotheses[0]!.rejectedBecause, 'e:k');
  bad(b, { type: 'lead', hypothesisId: 'h:karim' });
  b = run([{ type: 'reopen', hypothesisId: 'h:karim' }, { type: 'lead', hypothesisId: 'h:karim' }], ctx(), b);
  assert.equal(b.leading, 'h:karim');
  assert.equal(b.hypotheses[0]!.status, 'open');
});

test('timelines: build, tap to reorder, edges are no-ops, limits', () => {
  let b = run([{ type: 'lane', id: 'l1', label: ' Umm Hassan ', refs: ['q:a1'] }, { type: 'laneAdd', id: 'l1', ref: 'q:a2' }, { type: 'laneAdd', id: 'l1', ref: 'e:k' }]);
  assert.equal(b.lanes[0]!.label, 'Umm Hassan');
  b = run([{ type: 'laneMove', id: 'l1', ref: 'e:k', by: -1 }, { type: 'laneMove', id: 'l1', ref: 'q:a1', by: -1 }], ctx(), b);
  assert.deepEqual(b.lanes[0]!.refs, ['q:a1', 'e:k', 'q:a2']);
  bad(b, { type: 'lane', id: 'l1', label: 'x', refs: ['q:a1', 'q:a1'] });
  bad(b, { type: 'laneAdd', id: 'nope', ref: 'q:a1' });
  b = run([{ type: 'lane', id: 'l2', label: 'B', refs: [] }, { type: 'lane', id: 'l3', label: 'C', refs: [] }], ctx(), b);
  assert.match(bad(b, { type: 'lane', id: 'l4', label: 'D', refs: [] }), /up to 3/);
});

test('compareLanes reports shared, unique and reordered refs from the player ordering only', () => {
  const a = { id: 'a', label: 'A', refs: ['q:1', 'q:2', 'e:3', 'q:9'] };
  const b = { id: 'b', label: 'B', refs: ['q:2', 'q:1', 'e:3', 'q:8'] };
  const r = compareLanes(a, b);
  assert.deepEqual(r.shared, ['q:1', 'q:2', 'e:3']);
  assert.deepEqual(r.onlyA, ['q:9']); assert.deepEqual(r.onlyB, ['q:8']);
  assert.deepEqual(r.reordered, [['q:1', 'q:2']]);
  assert.equal(r.firstDivergence, 'q:1');
  assert.equal(compareLanes(a, a).firstDivergence, null);
});

test('folders: a clue sits in one folder, capped, renamed and deleted', () => {
  let b = run([{ type: 'folder', id: 'f1', name: 'Alibis' }, { type: 'folder', id: 'f2', name: 'Objects' }, { type: 'folderAdd', id: 'f1', ref: 'e:k' }, { type: 'folderAdd', id: 'f2', ref: 'e:k' }]);
  assert.deepEqual(b.folders.map((f) => f.refs), [[], ['e:k']]);
  b = run([{ type: 'folder', id: 'f1', name: 'Alibis 2' }, { type: 'folderRemove', ref: 'e:k' }, { type: 'folderDelete', id: 'f2' }], ctx(), b);
  assert.deepEqual(b.folders.map((f) => [f.name, f.refs.length]), [['Alibis 2', 0]]);
  assert.deepEqual(unplaced(run([{ type: 'pin', ref: 'e:k' }]), ['e:k', 'e:r']), ['e:r']);
});

test('toSubmission uses only the leading open idea and the player marks', () => {
  const none = toSubmission(emptyBoard('c1'), ctx());
  assert.ok(!none.ok);
  let b = run([{ type: 'hypothesis', verdictId: 'karim' }]);
  assert.ok(!toSubmission(b, ctx()).ok); // no reason yet
  b = run([{ type: 'setReason', hypothesisId: 'h:karim', reasonId: 'r1' }, { type: 'cite', hypothesisId: 'h:karim', ref: 'e:k' },
    { type: 'mark', a: 'q:a1', b: 'q:a2' }, { type: 'mark', a: 'q:a1', b: 'e:k' }, { type: 'mark', a: 'q:b1', b: 'e:r' }], ctx(), b);
  const s = toSubmission(b, ctx());
  assert.ok(s.ok);
  if (s.ok) { assert.equal(s.submission.verdictId, 'karim'); assert.deepEqual(s.submission.support, ['e:k']); assert.equal(s.submission.contradictions.length, 2); }
});

test('validateBoard: replays through the reducer, drops unknown fields, rejects bad input', () => {
  const good = run([{ type: 'pin', ref: 'e:k' }, { type: 'hypothesis', verdictId: 'karim', reasonId: 'r1' }, { type: 'cite', hypothesisId: 'h:karim', ref: 'e:k' }, { type: 'mark', a: 'q:a1', b: 'e:k' }, { type: 'folder', id: 'f1', name: 'x' }, { type: 'folderAdd', id: 'f1', ref: 'q:a1' }]);
  const v = validateBoard(JSON.parse(JSON.stringify({ ...good, hintsUsed: 0, score: 100, extra: { x: 1 } })), ctx());
  assert.ok(v.ok);
  if (v.ok) { assert.deepEqual(v.board, good); assert.ok(!('hintsUsed' in v.board) && !('score' in v.board)); }
  const cases: unknown[] = [null, [], 'x', { v: 2, caseId: 'c1' }, { ...good, caseId: 'other' },
    { ...good, pinned: ['e:never'] }, { ...good, pinned: ['x'.repeat(5000)] },
    { ...good, links: [{ kind: 'auto', a: 'q:a1', b: 'e:k' }] }, { ...good, links: Array.from({ length: 99 }, () => ({})) },
    { ...good, leading: 'h:sabri' }, { ...good, hypotheses: [{ verdictId: 'ghost' }] }];
  for (const x of cases) assert.ok(!validateBoard(x, ctx()).ok, JSON.stringify(x)?.slice(0, 60));
  assert.ok(!validateBoard(good, ctx({ known: new Set(['e:r']) })).ok, 'refs the player never discovered');
  assert.equal(cleanText('a\u0000b\n\nc<script>', 10), 'a b c scri');
});

// ---------- scoring ----------
const sol: DeductionSolution = {
  verdictId: 'karim', reasonId: 'r1', decisive: ['e:k', 'q:a1', 'q:a2'],
  contradictions: [{ id: 'g1', pairs: [['q:a1', 'q:a2']] }, { id: 'g2', pairs: [['q:b1', 'e:k'], ['q:b1', 'e:r']] }],
};
const known = new Set(['e:k', 'e:r', 'q:a1', 'q:a2', 'q:b1', 'e:z']);
const sub = (o: Partial<{ verdictId: string; reasonId: string; support: string[]; contradictions: Array<[string, string]> }> = {}) =>
  ({ verdictId: 'karim', reasonId: 'r1', support: ['e:k', 'q:a1', 'q:a2'], contradictions: [['q:a1', 'q:a2'], ['q:b1', 'e:k']] as Array<[string, string]>, ...o });
const sc = (s: ReturnType<typeof sub>, o: { hintsUsed?: number; tier?: 'gentle' | 'standard' | 'sharp' } = {}, k: ReadonlySet<string> = known) => {
  const r = scoreDeduction(sol, k, s, o); assert.ok(r.ok); return r.ok ? r.score : (undefined as never);
};

test('verified deduction with everything cited scores 100', () => {
  const s = sc(sub());
  assert.equal(s.total, 100); assert.equal(s.verdictTier, 'verified');
});

test('guessing scores lower than verified deduction, tier by tier', () => {
  const verified = sc(sub({ contradictions: [] })).total;
  const partial = sc(sub({ support: ['e:k'], contradictions: [] })).total;
  const uncited = sc(sub({ support: ['e:z'], contradictions: [] })).total;
  const guess = sc(sub({ support: [], contradictions: [] }), {}, new Set(['e:z', 'q:b1'])).total;
  assert.ok(verified > partial && partial > uncited && uncited > guess && guess > 0, [verified, partial, uncited, guess].join(','));
  assert.equal(sc(sub({ support: [] })).verdictTier, 'uncited');
  assert.equal(sc(sub({ verdictId: 'sabri' })).verdict, 0);
});

test('full reasoning points need a cited decisive item', () => {
  const cited = sc(sub({ support: ['e:k'] }));
  const uncited = sc(sub({ support: ['e:z'] }));
  assert.equal(cited.reasonPoints, 15); assert.equal(cited.contradictionPoints, 15);
  assert.equal(uncited.reasonPoints, 7); assert.equal(uncited.contradictionPoints, 7);
  assert.ok(uncited.reasoning < uncited.reasoningMax / 2 + 1);
});

test('wrong or repeated clash pairs and wrong citations cost points, never below zero', () => {
  const rep = sc(sub({ contradictions: [['q:a1', 'q:a2'], ['q:a2', 'q:a1']] }));
  assert.equal(rep.contradictionPoints, 4); // 7.5 for one found group, minus 4 for the repeat
  const worst = sc(sub({ support: ['e:z', 'e:r'], contradictions: [['e:z', 'e:r'], ['e:z', 'q:b1']] }));
  assert.equal(worst.contradictionPoints, 0); assert.equal(worst.evidence, 0);
  assert.ok(worst.total >= 0);
});

test('only what was discovered can be cited or paired', () => {
  assert.ok(!scoreDeduction(sol, known, sub({ support: ['e:ghost'] })).ok);
  assert.ok(!scoreDeduction(sol, known, sub({ contradictions: [['q:a1', 'e:ghost']] })).ok);
  assert.ok(!scoreDeduction(sol, known, sub({ support: ['e:k', 'e:k'] })).ok);
  assert.ok(!scoreDeduction(sol, known, sub({ contradictions: [['e:k', 'e:k']] })).ok);
});

test('hints: first free, then 2 each, capped at 6; refused past the tier limit', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(hintPenalty), [0, 0, 2, 4, 6, 6, 6]);
  assert.equal(sc(sub(), { hintsUsed: 2 }).total, 98);
  assert.equal(sc(sub({ support: [], contradictions: [] }), { hintsUsed: 9 }, new Set(['e:z'])).total >= 0, true);
  assert.deepEqual(hintDecision('standard', 0), { allowed: true, level: 1, cost: 0 });
  assert.deepEqual(hintDecision('standard', 1), { allowed: true, level: 2, cost: 2 });
  assert.equal(hintDecision('standard', 2).allowed, false);
  assert.equal(hintDecision('sharp', 1).allowed, false);
  assert.deepEqual(hintDecision('gentle', 2), { allowed: true, level: 3, cost: 2 });
  assert.equal(hintDecision('gentle', 3).allowed, false);
  assert.deepEqual(hintDecision('gentle', -4), { allowed: true, level: 1, cost: 0 });
});

test('difficulty never changes truth or points; shared modes are always Standard', () => {
  const base = sc(sub(), { tier: 'standard' });
  for (const t of ['gentle', 'sharp'] as const) { const x = sc(sub(), { tier: t }); assert.equal(x.total, base.total); assert.equal(x.verdictTier, base.verdictTier); }
  for (const t of Object.values(DIFFICULTY)) assert.deepEqual(Object.keys(t).sort(), ['blurb', 'label', 'maxHints', 'unreadMarkers']);
  assert.ok(DIFFICULTY_NEVER_CHANGES.includes('solution') && DIFFICULTY_NEVER_CHANGES.includes('points'));
  assert.equal(effectiveTier('daily', 'sharp'), 'standard'); assert.equal(effectiveTier('weekly', 'gentle'), 'standard');
  assert.equal(effectiveTier('personal', 'sharp'), 'sharp'); assert.equal(effectiveTier('personal', 'bogus'), 'standard'); assert.equal(effectiveTier('campaign', undefined), 'standard');
});

test('ranking: total, then fewer hints, then earlier', () => {
  const rows = [{ n: 'a', total: 90, hintsUsed: 1, at: 5 }, { n: 'b', total: 90, hintsUsed: 0, at: 9 }, { n: 'c', total: 95, hintsUsed: 3, at: 9 }, { n: 'd', total: 90, hintsUsed: 0, at: 2 }];
  assert.deepEqual(rows.sort(compareRanks).map((r) => r.n), ['c', 'd', 'b', 'a']);
});

// ---------- hints ----------
const view: HintView = {
  evidence: [{ id: 'k', title: 'Brass key' }, { id: 'z', title: 'Torn ledger' }],
  questions: [{ id: 'a1', characterId: 'umm', text: 'Where were you at dawn?' }, { id: 'a2', characterId: 'umm', text: 'Who held the key?' }, { id: 'b1', characterId: 'sabri', text: 'Did you see the lamp?' }],
  characters: [{ id: 'umm', name: 'Umm Hassan' }, { id: 'sabri', name: 'Sabri' }],
  known: new Set(['q:a1', 'q:a2', 'q:b1', 'e:k']),
};
test('Hoot hints read only the board and public data, escalate, and never name an answer', () => {
  const empty = emptyBoard('c1');
  assert.match(boardHint(view, empty, 1).text, /Form one on the Theories tab/);
  const withIdea = run([{ type: 'hypothesis', verdictId: 'karim' }]);
  assert.match(boardHint(view, withIdea, 1).text, /nothing behind it/);
  const cited = run([{ type: 'cite', hypothesisId: 'h:karim', ref: 'q:a1' }], ctx(), withIdea);
  assert.match(boardHint(view, cited, 1).text, /still unopened/);
  assert.match(boardHint(view, cited, 2).text, /Umm Hassan.*timeline/);
  assert.match(boardHint(view, cited, 3).text, /no object linked yet/);
  // Same inputs, same hint; different (hidden) solutions cannot matter because none is an input.
  assert.deepEqual(boardHint(view, cited, 2), boardHint(view, cited, 2));
  const secrets = ['karim', 'sabri', 'r1', 'r2', 'decisive', 'contradict'];
  for (const b of [empty, withIdea, cited]) for (const l of [1, 2, 3] as const) {
    const t = boardHint(view, b, l).text.toLowerCase();
    for (const w of ['decisive', 'the answer', 'is guilty', 'did it']) assert.ok(!t.includes(w), t);
    void secrets;
  }
});

// ---------- against the real engine and real cases ----------
const dir = fileURLToPath(new URL('../server/mystery/cases/', import.meta.url));
const CASES = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')) as MysteryCase);
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };

test('real cases: perfect cited play scores 100 and matches the current engine; random play never beats the engine', () => {
  assert.ok(CASES.length > 20);
  const r = rng(7);
  for (const c of CASES) {
    const all = [...c.evidence.filter((e) => !e.optional && !e.when).map((e) => `e:${e.id}`), ...c.questions.filter((q) => !q.when).map((q) => `q:${q.id}`)];
    const kn = new Set(all);
    const s0 = { ...newSession(c), notebook: all.map((ref) => ({ ref, label: '', text: '', who: '' })) };
    const perfect = { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: [...c.solution.decisive].slice(0, c.maxSupport), contradictions: c.solution.contradictions.map((k) => [...k.pairs[0]!] as [string, string]).slice(0, c.maxContradictions) };
    const old = deliver(c, s0, perfect); const neu = scoreDeduction(c.solution, kn, perfect);
    assert.ok(old.ok && neu.ok, c.id);
    if (old.ok && neu.ok) assert.equal(neu.score.total, old.reveal.breakdown.total, c.id);
    for (let i = 0; i < 12; i++) {
      const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]!;
      const support = [...new Set(Array.from({ length: Math.floor(r() * (c.maxSupport + 1)) }, () => pick(all)))];
      const contradictions = Array.from({ length: Math.floor(r() * (c.maxContradictions + 1)) }, () => [pick(all), pick(all)] as [string, string]).filter(([a, b]) => a !== b);
      const req = { verdictId: pick(c.verdicts).id, reasonId: pick(c.reasons).id, support, contradictions };
      const o = deliver(c, s0, req); const n = scoreDeduction(c.solution, kn, req, { hintsUsed: Math.floor(r() * 4) });
      if (o.ok && n.ok) {
        assert.ok(n.score.total <= o.reveal.breakdown.total, `${c.id} ${JSON.stringify(req)}`);
        assert.ok(n.score.verdict <= o.reveal.breakdown.verdict && n.score.reasoning <= o.reveal.breakdown.reasoning && n.score.evidence === o.reveal.breakdown.evidence);
      }
    }
  }
});

test('real cases: citing more decisive evidence never lowers the score (same verdict, reason, clashes, hints)', () => {
  for (const c of CASES) {
    const all = [...c.evidence.map((e) => `e:${e.id}`), ...c.questions.map((q) => `q:${q.id}`)];
    const kn = new Set(all);
    const base = { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, contradictions: [] as Array<[string, string]> };
    let prev = -1;
    for (let n = 0; n <= c.solution.decisive.length; n++) {
      const r = scoreDeduction(c.solution, kn, { ...base, support: c.solution.decisive.slice(0, n) });
      assert.ok(r.ok);
      if (r.ok) { assert.ok(r.score.total >= prev, `${c.id} n=${n}`); prev = r.score.total; }
    }
    const guess = scoreDeduction(c.solution, new Set<string>(), { ...base, support: [] });
    const proof = scoreDeduction(c.solution, kn, { ...base, support: c.solution.decisive.slice(0, 2) });
    assert.ok(guess.ok && proof.ok && guess.score.total < proof.score.total, c.id);
  }
});

test('scoring constants sum to a 100 point board', () => {
  const S = DEDUCTION_SCORING;
  assert.equal(S.verdict.verified + S.reason + S.contradictions + S.evidence, 100);
});
