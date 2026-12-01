import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, deliver, inspect, newSession, toPublic, validateCase } from './engine.ts';
import { MERCHANT_CHEST as C } from './merchant-chest.ts';
import type { MysterySession } from '../../shared/mystery-types.ts';

const play = (qs: string[], ev: string[] = []): MysterySession => {
  let s = newSession(C);
  for (const q of qs) { const r = ask(C, s, q); assert.ok(r.ok, q); if (r.ok) s = r.session; }
  for (const e of ev) { const r = inspect(C, s, e); assert.ok(r.ok, e); if (r.ok) s = r.session; }
  return s;
};
const best = { verdictId: 'karim', reasonId: 'r-contradicted', support: ['e:receipt', 'q:umm-dawn', 'q:karim-home'], contradictions: [['q:karim-home', 'q:umm-dawn'], ['q:karim-key', 'e:receipt']] as Array<[string, string]> };

test('merchant chest passes schema and solvability validation', () => { assert.deepEqual(validateCase(C), []); });

test('public projection never contains the solution, answers or evidence detail', () => {
  const j = JSON.stringify(toPublic(C));
  for (const q of C.questions) assert.ok(!j.includes(q.answer.slice(0, 30)), q.id);
  for (const e of C.evidence) assert.ok(!j.includes(e.detail.slice(0, 30)), e.id);
  assert.ok(!j.includes('solution') && !j.includes('truth') && !j.includes('blue paint'));
  assert.ok(!j.includes(C.solution.truth.slice(0, 30)));
  assert.ok(!j.includes(C.proverb.en));
});

test('perfect investigation scores 100', () => {
  const s = play(['karim-home', 'umm-dawn', 'karim-key'], ['receipt', 'map']);
  const r = deliver(C, s, best);
  assert.ok(r.ok && r.reveal.breakdown.total === 100, JSON.stringify(r.ok && r.reveal.breakdown));
});

test('alternative valid path (ask Sabri about keys instead) also scores 100', () => {
  const s = play(['karim-home', 'umm-dawn', 'sabri-key'], ['receipt']);
  const r = deliver(C, s, { ...best, contradictions: [['q:karim-home', 'q:umm-dawn'], ['q:receipt'.replace('q:receipt', 'e:receipt'), 'q:sabri-key']] });
  assert.ok(r.ok && r.reveal.breakdown.total === 100);
});

test('budget is enforced; repeat questions are free', () => {
  let s = play(['karim-home', 'karim-home', 'karim-home']);
  assert.equal(s.questionsLeft, C.questionBudget - 1);
  s = play(C.questions.slice(0, C.questionBudget).map((q) => q.id));
  const r = ask(C, s, C.questions[C.questionBudget]!.id);
  assert.equal(r.ok, false);
});

test('a lucky guess with no investigation cannot score well', () => {
  const r = deliver(C, newSession(C), { verdictId: 'karim', reasonId: 'r-contradicted', support: [], contradictions: [] });
  assert.ok(r.ok);
  if (r.ok) { assert.equal(r.reveal.breakdown.verdict, 25); assert.ok(r.reveal.breakdown.total <= 40); }
});

test('clicking everything does not help: citing wrong evidence and false clashes loses points', () => {
  const s = play(['karim-home', 'umm-dawn', 'karim-key'], ['receipt', 'lock', 'invite', 'ledger', 'dust', 'map']);
  const wrong = deliver(C, s, { ...best, support: ['e:lock', 'e:invite', 'e:ledger'], contradictions: [['e:lock', 'e:invite'], ['e:ledger', 'e:dust']] });
  assert.ok(wrong.ok);
  if (wrong.ok) { assert.equal(wrong.reveal.breakdown.evidence, 0); assert.equal(wrong.reveal.breakdown.contradictionPoints, 0); }
});

test('cannot cite what was not discovered; duplicates and double delivery rejected', () => {
  const s = play(['karim-home']);
  assert.equal(deliver(C, s, { ...best, support: ['q:umm-dawn'] }).ok, false);
  assert.equal(deliver(C, s, { ...best, support: ['q:karim-home', 'q:karim-home'] }).ok, false);
  const ok = deliver(C, s, { ...best, support: ['q:karim-home'], contradictions: [] });
  assert.ok(ok.ok);
  if (ok.ok) assert.equal(deliver(C, ok.session, { ...best, support: [], contradictions: [] }).ok, false);
  if (ok.ok) assert.equal(ask(C, ok.session, 'umm-dawn').ok, false);
});

test('wrong verdict scores no verdict points; motive-only reason scores no reason points', () => {
  const s = play(['karim-home', 'umm-dawn', 'karim-key'], ['receipt']);
  const r = deliver(C, s, { ...best, verdictId: 'nadia', reasonId: 'r-motive' });
  assert.ok(r.ok);
  if (r.ok) { assert.equal(r.reveal.breakdown.verdict, 0); assert.equal(r.reveal.breakdown.reasonPoints, 0); assert.equal(r.reveal.verdictCorrect, false); }
});

test('missed leads explain what the player skipped', () => {
  const r = deliver(C, play(['karim-errands']), { verdictId: 'karim', reasonId: 'r-motive', support: [], contradictions: [] });
  assert.ok(r.ok);
  if (r.ok) assert.ok(r.reveal.missedLeads.length >= 3);
});

test('missed leads derive from pair structure: any completed alternative counts as found', () => {
  const viaKarim = deliver(C, play(['karim-home', 'umm-dawn', 'karim-key'], ['receipt']), { verdictId: 'karim', reasonId: 'r-contradicted', support: [], contradictions: [] });
  const viaSabri = deliver(C, play(['karim-home', 'umm-dawn', 'sabri-key'], ['receipt']), { verdictId: 'karim', reasonId: 'r-contradicted', support: [], contradictions: [] });
  assert.ok(viaKarim.ok && viaSabri.ok);
  if (viaKarim.ok && viaSabri.ok) { assert.deepEqual(viaKarim.reveal.missedLeads, []); assert.deepEqual(viaSabri.reveal.missedLeads, []); }
  const none = deliver(C, play(['karim-home', 'umm-dawn']), { verdictId: 'karim', reasonId: 'r-contradicted', support: [], contradictions: [] });
  assert.ok(none.ok); if (none.ok) assert.ok(none.reveal.missedLeads.length >= 1);
});
