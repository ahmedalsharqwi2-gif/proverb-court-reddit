import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, inspect, newSession, solvePuzzle, toPublic, validateCase } from './engine.ts';
import { CAMPAIGN_CASES } from './campaign.ts';
import type { MysterySession } from '../../shared/mystery-types.ts';

const withPuzzles = Object.values(CAMPAIGN_CASES).filter((c) => c.puzzles?.length);

test('cases with puzzles validate and have at least cases 2 and 6', () => {
  assert.ok(withPuzzles.length >= 2);
  for (const c of withPuzzles) assert.deepEqual(validateCase(c), [], c.id);
});

test('public projection hides locked findings and never carries the answer', () => {
  for (const c of withPuzzles) {
    const j = JSON.stringify(toPublic(c, undefined, 1, newSession(c)));
    for (const pz of c.puzzles!) {
      const f = c.evidence.find((e) => e.id === pz.finding)!;
      assert.ok(!j.includes(f.detail.slice(0, 30)), pz.id);
      assert.ok(!toPublic(c, undefined, 1, newSession(c)).evidence.some((e) => e.id === f.id), 'locked card hidden');
    }
    assert.ok(!j.includes('"order":') && !j.includes('answerOrder') && !j.includes('"differs"') && !j.includes('"disturbed"'), c.id);
  }
});

const inspectAll = (c: (typeof withPuzzles)[number], ids: string[]): MysterySession => {
  let s = newSession(c);
  for (const id of ids) { const r = inspect(c, s, id); assert.ok(r.ok, id); if (r.ok) s = r.session; }
  return s;
};

test('a puzzle needs its evidence first and a wrong answer costs nothing', () => {
  for (const c of withPuzzles) {
    const pz = c.puzzles![0]!;
    const fresh = newSession(c);
    assert.equal(solvePuzzle(c, fresh, pz.id, {}).ok, false);
    const s = inspectAll(c, pz.requiresEvidence);
    const r = solvePuzzle(c, s, pz.id, { garbage: true });
    assert.ok(r.ok && !r.solved);
    if (r.ok) assert.deepEqual(r.session, s);
  }
});

test('locked finding cannot be inspected before the puzzle is solved', () => {
  for (const c of withPuzzles) {
    const r = inspect(c, inspectAll(c, c.puzzles![0]!.requiresEvidence), c.puzzles![0]!.finding);
    assert.equal(r.ok, false);
  }
});

test('case 2 timeline and case 6 seals: right answer solves, adds the finding, then it is inspectable', () => {
  const c2 = CAMPAIGN_CASES['mystery-s1-02']!;
  const p2 = c2.puzzles![0]!;
  const s2 = inspectAll(c2, p2.requiresEvidence);
  const r2 = solvePuzzle(c2, s2, p2.id, p2.order);
  assert.ok(r2.ok && r2.solved && r2.entry);
  if (r2.ok) {
    assert.ok(r2.session.notebook.some((n) => n.ref === `e:${p2.finding}`));
    assert.ok(toPublic(c2, undefined, 1, r2.session).evidence.some((e) => e.id === p2.finding));
  }
  const c6 = CAMPAIGN_CASES['mystery-117']!;
  const p6 = c6.puzzles![0]!;
  const s6 = inspectAll(c6, p6.requiresEvidence);
  const bad = solvePuzzle(c6, s6, p6.id, { differs: [0], disturbed: 'x' });
  assert.ok(bad.ok && !bad.solved);
  const good = solvePuzzle(c6, s6, p6.id, { differs: [0, 1, 2], disturbed: 'stones' });
  assert.ok(good.ok && good.solved && good.session.notebook.some((n) => n.ref === `e:${p6.finding}`));
});

test('puzzle content is withheld until its evidence is inspected, then shows only what the player found', () => {
  for (const c of withPuzzles) {
    const pz = c.puzzles![0]!;
    if (pz.kind === 'timeline') continue;
    assert.equal(toPublic(c, undefined, 1, newSession(c)).puzzles![0]!.spec, null, pz.id);
  }
  const c7 = CAMPAIGN_CASES['mystery-s1-07']!;
  const s = inspectAll(c7, ['inkbook', 'roster']);
  const spec1 = toPublic(c7, undefined, 1, s).puzzles![0]!.spec as { statements: unknown[]; evidence: Array<{ id: string }> };
  assert.equal(spec1.statements.length, 0); // nothing asked yet
  assert.deepEqual(spec1.evidence.map((e) => e.id).sort(), ['inkbook', 'roster']);
  assert.equal(solvePuzzle(c7, s, c7.puzzles![0]!.id, { challenges: [{ statement: 'pryce-ink', evidence: 'oathbook' }] }).ok, false);
  const c4 = CAMPAIGN_CASES['mystery-s1-04']!;
  const r0 = (toPublic(c4, undefined, 1, inspectAll(c4, ['register', 'keyslate'])).puzzles![0]!.spec as { records: unknown[] }).records.length;
  const r1 = (toPublic(c4, undefined, 1, inspectAll(c4, ['register', 'keyslate', 'boards', 'lock'])).puzzles![0]!.spec as { records: unknown[] }).records.length;
  assert.ok(r1 > r0 && r1 === 6);
});

test('finale board only lists records from evidence the player inspected', () => {
  const c8 = CAMPAIGN_CASES['mystery-s1-08']!;
  const req = c8.puzzles![0]!.requiresEvidence;
  const cards = (s: MysterySession) => (toPublic(c8, undefined, 1, s).puzzles![0]!.spec as { cards: Array<{ id: string }> } | null)?.cards.map((x) => x.id) ?? [];
  assert.equal(cards(newSession(c8)).length, 0, 'locked until the evidence is inspected');
  const own = inspectAll(c8, req);
  assert.deepEqual(cards(own).sort(), c8.puzzles![0]!.requiresEvidence.filter((id) => ['pledge', 'debtnote', 'marrbook', 'wages', 'punch'].includes(id)).sort());
  const more = cards({ ...own, seen: ['mystery-122:weights', 'mystery-s1-02:order', 'mystery-s1-04:nope'] });
  assert.ok(more.includes('weights') && more.includes('order') && !more.includes('nope'));
  assert.ok(more.length < 19);
});

test('case 7 confrontation lists a statement once the clerk has been asked, and a challenge then solves', () => {
  const c7 = CAMPAIGN_CASES['mystery-s1-07']!;
  let s = inspectAll(c7, ['inkbook', 'roster']);
  const none = (toPublic(c7, undefined, 1, s).puzzles![0]!.spec as { statements: unknown[] }).statements.length;
  assert.equal(none, 0);
  const r = ask(c7, s, 'pryce-ink'); assert.ok(r.ok); if (r.ok) s = r.session;
  const st = (toPublic(c7, undefined, 1, s).puzzles![0]!.spec as { statements: Array<{ id: string }> }).statements;
  assert.deepEqual(st.map((x) => x.id), ['pryce-ink']);
  const out = solvePuzzle(c7, s, c7.puzzles![0]!.id, { challenges: [{ statement: 'pryce-ink', evidence: 'inkbook' }] });
  assert.ok(out.ok);
});
