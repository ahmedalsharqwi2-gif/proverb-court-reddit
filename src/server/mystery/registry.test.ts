import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MYSTERIES, mysteryIndexForDay, MYSTERY_EPOCH_MS } from './registry.ts';
import { ask, deliver, inspect, newSession, toPublic, validateCase } from './engine.ts';

test('every mystery passes schema and solvability validation', () => {
  for (const c of MYSTERIES) assert.deepEqual(validateCase(c), [], c.id);
  assert.equal(new Set(MYSTERIES.map((c) => c.id)).size, MYSTERIES.length);
});

test('every mystery: public projection leaks nothing; optimal path scores 100; pure guess does not', () => {
  for (const c of MYSTERIES) {
    const pub = JSON.stringify(toPublic(c));
    for (const q of c.questions) assert.ok(!pub.includes(q.answer.slice(0, 25)), `${c.id} ${q.id}`);
    for (const e of c.evidence) assert.ok(!pub.includes(e.detail.slice(0, 25)), `${c.id} ${e.id}`);
    assert.ok(!pub.includes(c.proverb.en) && !pub.includes(c.proverb.ar), `${c.id} proverb leaks pre-verdict`);
    assert.ok(!c.questions.some((q) => q.answer.includes(c.proverb.ar)), `${c.id} witness says the proverb`);
    // optimal: discover decisive refs + cheapest pair of each contradiction
    let s = newSession(c); const want = new Set<string>(c.solution.decisive);
    const clashes: Array<[string, string]> = [];
    for (const k of c.solution.contradictions) {
      const pr = [...k.pairs].sort((a, b) => a.filter((r) => r.startsWith('q:') && !want.has(r)).length - b.filter((r) => r.startsWith('q:') && !want.has(r)).length)[0]!;
      pr.forEach((r) => want.add(r)); clashes.push([pr[0]!, pr[1]!]);
    }
    for (const r of want) { const x = r.startsWith('q:') ? ask(c, s, r.slice(2)) : inspect(c, s, r.slice(2)); assert.ok(x.ok, `${c.id} ${r}`); if (x.ok) s = x.session; }
    const best = deliver(c, s, { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: c.solution.decisive.slice(0, c.maxSupport), contradictions: clashes });
    assert.ok(best.ok && best.reveal.breakdown.total === 100, `${c.id} optimal != 100`);
    // pure guess with the right verdict and nothing discovered cannot exceed 40
    const wrongVerdict = c.verdicts.find((v) => v.id !== c.solution.verdictId)!.id;
    const g = deliver(c, newSession(c), { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: [], contradictions: [] });
    assert.ok(g.ok && g.reveal.breakdown.total <= 40, c.id);
    assert.notEqual(wrongVerdict, c.solution.verdictId);
  }
});

test('daily rotation is deterministic, UTC based and cycles through every case', () => {
  const seen = new Set<number>();
  for (let d = 0; d < MYSTERIES.length; d++) seen.add(mysteryIndexForDay(MYSTERY_EPOCH_MS + d * 86400000 + 3600_000));
  assert.equal(seen.size, MYSTERIES.length);
  assert.equal(mysteryIndexForDay(MYSTERY_EPOCH_MS), 0);
  assert.equal(mysteryIndexForDay(MYSTERY_EPOCH_MS - 1), MYSTERIES.length - 1); // before the epoch wraps without crashing
});
