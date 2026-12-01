import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeFromBytes, DUEL_ALPHABET, DUEL_CODE_LEN, joinDuel, newDuel, opponentOf, outcomeFor, parseInvite, pickCaseId, roleOf } from './duel.ts';

const ids = ['a', 'b', 'c', 'd', 'e'];
const budgets: Record<string, number> = { a: 5, b: 6, c: 7, d: 5, e: 8 };

test('codes use only the safe alphabet and the fixed length', () => {
  const c = codeFromBytes([0, 1, 2, 3, 250, 255, 31, 32]);
  assert.equal(c.length, DUEL_CODE_LEN);
  assert.ok([...c].every((ch) => DUEL_ALPHABET.includes(ch)));
  assert.ok(!/[01OIL]/.test(DUEL_ALPHABET));
});

test('parseInvite accepts codes, dashed codes, links and rejects junk', () => {
  const c = 'ABCD2345';
  assert.equal(parseInvite(c), c);
  assert.equal(parseInvite(' abcd-2345 '), c);
  assert.equal(parseInvite('https://www.reddit.com/r/sub/comments/x/?duel=ABCD2345'), c);
  assert.equal(parseInvite('duel:ABCD2345'), c);
  assert.equal(parseInvite('join me at /ABCD2345 please'), c);
  assert.equal(parseInvite(''), null);
  assert.equal(parseInvite('hello'), null);
  assert.equal(parseInvite('ABCD234'), null);
  assert.equal(parseInvite('ABCD23456'), null);
});

test('pickCaseId is deterministic and in range; empty pool gives null', () => {
  assert.equal(pickCaseId(ids, 'X1'), pickCaseId(ids, 'X1'));
  for (const k of ['p', 'q', 'r', 'ABCD2345']) assert.ok(ids.includes(pickCaseId(ids, k)!));
  assert.equal(pickCaseId([], 'x'), null);
});

test('newDuel gives one case and the same budget for both players', () => {
  const m = newDuel('ABCD2345', ids, (c) => budgets[c], 'alice', 1000)!;
  assert.equal(m.budget, budgets[m.caseId]);
  assert.equal(m.joiner, null);
  assert.equal(newDuel('x', [], () => 1, 'alice', 1), null);
  assert.equal(newDuel('x', ids, () => undefined, 'alice', 1), null);
});

test('join: second player joins, repeats are idempotent, a third is refused', () => {
  const m = newDuel('ABCD2345', ids, (c) => budgets[c], 'alice', 1)!;
  const j = joinDuel(m, 'bob');
  assert.ok(j.ok && j.changed && j.role === 'joiner' && j.meta.joiner === 'bob');
  if (!j.ok) return;
  const again = joinDuel(j.meta, 'bob'); assert.ok(again.ok && !again.changed);
  const own = joinDuel(j.meta, 'alice'); assert.ok(own.ok && own.role === 'creator' && !own.changed);
  const third = joinDuel(j.meta, 'carol'); assert.ok(!third.ok && third.code === 409);
  assert.equal(roleOf(j.meta, 'carol'), null);
  assert.equal(opponentOf(j.meta, 'alice'), 'bob');
  assert.equal(opponentOf(j.meta, 'bob'), 'alice');
  assert.equal(opponentOf(j.meta, 'carol'), null);
  assert.equal(opponentOf(m, 'alice'), null); // no fake opponent before someone really joins
});

test('outcome: waits for both, higher server score wins, tie-breaks, draw', () => {
  const r = (score: number, verdictCorrect = true, questionsLeft = 2) => ({ score, verdictCorrect, questionsLeft });
  assert.equal(outcomeFor(r(80), null), null);
  assert.equal(outcomeFor(null, r(80)), null);
  assert.equal(outcomeFor(r(90), r(80))!.winner, 'me');
  assert.equal(outcomeFor(r(70), r(80))!.winner, 'them');
  assert.equal(outcomeFor(r(80, true), r(80, false))!.winner, 'me');
  assert.equal(outcomeFor(r(80, true, 1), r(80, true, 3))!.winner, 'them');
  assert.equal(outcomeFor(r(80), r(80))!.winner, 'draw');
});
