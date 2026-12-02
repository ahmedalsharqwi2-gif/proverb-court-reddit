/** Puzzle-key secrecy and attempt-tampering tests (brief points 3 and 5).
 *  Route-level over the real Hono routes + in-memory Devvit fake, same harness as
 *  security.test.ts. Asserts hidden puzzle data (real masses, answer keys, crack tables)
 *  never leave the server before a legit solve, that weighing feedback carries only the
 *  tilt, and that attempt counts and session state cannot be tampered with from the client. */
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { mystery } from './mystery.ts';
import { campaign } from './campaign.ts';
import { hoot } from './hoot.ts';
import { reset, setUser } from '../../../tools/fake-devvit.ts';
import { MYSTERIES } from '../mystery/registry.ts';
import { CAMPAIGN, CAMPAIGN_CASES } from '../mystery/campaign.ts';

const app = new Hono();
app.route('/api/mystery', mystery);
app.route('/api/campaign', campaign);
app.route('/api/campaign/hoot', hoot);

async function call(method: string, path: string, body?: unknown): Promise<{ code: number; body: any; raw: string }> {
  const init: RequestInit | undefined = body === undefined
    ? undefined
    : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  const res = await app.request(path, init);
  const raw = await res.text();
  return { code: res.status, body: JSON.parse(raw || 'null'), raw };
}
const GET = (path: string) => call('GET', path);
const POST = (path: string, body?: unknown) => call('POST', path, body ?? {});

/** Strings that must never appear in a server response before the corresponding solve. */
const HIDDEN = ['"mass"', 'canOpenRoom6At7thBell', '"cracks"', 'holdLine', 'deflectLine', 'answerOrder', '"plaintext"'];

const C1 = CAMPAIGN_CASES[CAMPAIGN.order[0]!.caseId]!; // mystery-122, scale puzzle
const SCALE = C1.puzzles!.find((p) => p.kind === 'scale')!;
const ANSWER_ITEM = 'stall-4'; // the hidden answer in the server-only key; public as an item id only

beforeEach(() => { reset(); setUser('alice'); });

test('every campaign case payload is free of hidden puzzle keys (fresh session)', async () => {
  for (const step of CAMPAIGN.order) {
    // Unlock state does not matter for secrecy: even an error payload must be clean. Solve nothing.
    const r = await GET(`/api/campaign/case/${step.caseId}`);
    for (const h of HIDDEN) assert.ok(!r.raw.includes(h), `${step.caseId}: response contains ${h}`);
  }
});

test('daily case payload is free of hidden puzzle keys', async () => {
  const r = await GET(`/api/mystery/${MYSTERIES[0]!.id}`);
  for (const h of HIDDEN) assert.ok(!r.raw.includes(h), `daily: response contains ${h}`);
});

test('scale: the public spec carries stamps and sides only — no masses, no marked answer', async () => {
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: 'weights' })).code, 200);
  const r = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(r.code, 200);
  const spec = r.body.mystery.puzzles.find((p: any) => p.id === SCALE.id)?.spec;
  assert.ok(spec, 'scale spec must be public once its evidence is inspected');
  assert.equal(spec.kind, 'scale');
  for (const item of spec.items) assert.deepEqual(Object.keys(item).sort(), ['id', 'side', 'stamp']);
  for (const h of HIDDEN) assert.ok(!r.raw.includes(h), `scale payload contains ${h}`);
});

test('scale: a weighing returns only the tilt; the finding is hidden until a correct pick', async () => {
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: 'weights' })).code, 200);
  const w = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { weigh: { left: ['stall-1'], right: ['ref-1'] } } });
  assert.equal(w.code, 200, JSON.stringify(w.body));
  assert.equal(w.body.solved, false);
  assert.deepEqual(w.body.detail, { tilt: 'level' });
  for (const h of HIDDEN) assert.ok(!w.raw.includes(h), `weighing response contains ${h}`);
  // A wrong pick solves nothing and reveals no card.
  const wrong = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { pick: 'stall-1' } });
  assert.equal(wrong.code, 200);
  assert.equal(wrong.body.solved, false);
  // "pulls heavy" appears only in the locked finding card, not in any inspected evidence.
  assert.ok(!wrong.raw.includes('pulls heavy'), 'wrong pick must not reveal the finding');
  // A final pick is only judged for a weight that has been on the scale (anti-guessing).
  const w4 = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { weigh: { left: [ANSWER_ITEM], right: ['ref-4'] } } });
  assert.equal(w4.code, 200);
  assert.equal(w4.body.detail?.tilt, 'left');
  // The correct pick is checked on the server; only then does the finding card exist for this player.
  const right = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { pick: ANSWER_ITEM } });
  assert.equal(right.code, 200);
  assert.equal(right.body.solved, true);
  const after = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(after.body.session.puzzles[SCALE.id], true, 'the solve is recorded server-side');
});

test('scale: anti-guessing — a pick without a weighing behind it is never judged', async () => {
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: 'weights' })).code, 200);
  // Zero weighings: even the correct pick is sent back to the scale, nothing solves.
  const blind = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { pick: ANSWER_ITEM } });
  assert.equal(blind.code, 200);
  assert.equal(blind.body.solved, false, 'a blind pick must not solve');
  assert.match(blind.body.message, /[Ww]eigh/);
  // Weighing other weights does not unlock the unpicked one.
  await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { weigh: { left: ['stall-1'], right: ['ref-1'] } } });
  const unweighed = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { pick: ANSWER_ITEM } });
  assert.equal(unweighed.body.solved, false, 'a pick of an unweighed weight must not solve');
  // Once the weight has been on the scale, the same pick is judged normally (no lockout).
  await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { weigh: { left: [ANSWER_ITEM, 'stall-1'], right: ['ref-4', 'ref-1'] } } });
  const judged = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { pick: ANSWER_ITEM } });
  assert.equal(judged.body.solved, true, 'a weighed pick is judged');
});

test('scale: client cannot forge the solve — no solved flags, no session injection, evidence gate holds', async () => {
  // Without inspecting the weights, even the correct pick is refused.
  const early = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { pick: ANSWER_ITEM } });
  assert.equal(early.code, 400);
  // Session fields and solved flags in the body are ignored.
  const forged = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, {
    answer: { pick: ANSWER_ITEM }, solved: true, session: { puzzles: { [SCALE.id]: true }, inspected: ['weights'], done: true },
  });
  assert.equal(forged.code, 400, 'the gate must come from server state, not the request body');
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: 'weights' })).code, 200);
  const flagOnly = await POST(`/api/campaign/case/${C1.id}/puzzle/${SCALE.id}`, { answer: { solved: true } });
  assert.equal(flagOnly.code, 200);
  assert.equal(flagOnly.body.solved, false, 'a "solved" flag is not an answer');
  // The locked finding card cannot be inspected directly before the solve.
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: SCALE.finding })).code, 400);
});

test("hoot: the confession and E5 content cannot appear before their moment (fresh player)", async () => {
  // A player who has solved nothing must see no confession, no E5, no twist words anywhere.
  const st = await GET('/api/campaign/hoot/state');
  assert.equal(st.code, 200);
  assert.equal(st.body.confessionAvailable, false);
  assert.equal(st.body.endingE5Available, false);
  const content = await GET('/api/campaign/hoot/content');
  assert.equal(content.code, 200);
  for (const leak of ['rafters', 'Unwritten Page', 'pupil', 'confession']) {
    assert.ok(!content.raw.includes(leak), `premature Hoot content: ${leak}`);
  }
  // No internal build notes ever leave the server.
  assert.ok(!content.raw.includes('NEEDS') && !content.raw.includes('"engine"'), 'dev notes leaked');
});

test('questions: the budget is enforced on the server; extra asks are rejected', async () => {
  const c = MYSTERIES[0]!;
  const ids = c.questions.map((q) => q.id);
  assert.ok(ids.length > c.questionBudget, 'test case must offer more questions than its budget');
  for (let i = 0; i < c.questionBudget; i++) {
    const r = await POST(`/api/mystery/${c.id}/ask`, { id: ids[i] });
    assert.equal(r.code, 200, `ask ${i + 1}: ${JSON.stringify(r.body)}`);
  }
  const over = await POST(`/api/mystery/${c.id}/ask`, { id: ids[c.questionBudget] });
  assert.equal(over.code, 400, 'one question over budget must be rejected');
  const s = await GET(`/api/mystery/${c.id}`);
  assert.equal(s.body.session.questionsLeft, 0);
  assert.equal(s.body.session.asked.length, c.questionBudget);
  // Re-asking a spent question stays free (not a tamper vector).
  assert.equal((await POST(`/api/mystery/${c.id}/ask`, { id: ids[0] })).code, 200);
  const s2 = await GET(`/api/mystery/${c.id}`);
  assert.equal(s2.body.session.asked.length, c.questionBudget);
});
