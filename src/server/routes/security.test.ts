/** Route-level security, scoring-authority and two-profile isolation tests.
 *  These run against the REAL Hono route modules with the in-memory Devvit fake
 *  (tools/fake-devvit.ts, wired by tools/register.mjs). No client code runs here:
 *  every expectation is recomputed independently through the engine. */
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Hono } from 'hono';
import { mystery, weekKey } from './mystery.ts';
import { campaign } from './campaign.ts';
import { personal } from './personal.ts';
import survival from './survival.ts';
import { keys, redis, reset, setUser } from '../../../tools/fake-devvit.ts';
import { MYSTERIES } from '../mystery/registry.ts';
import { CAMPAIGN, CAMPAIGN_CASES } from '../mystery/campaign.ts';
import { ask, deliver, inspect, newSession, toPublic, NO_FLAGS } from '../mystery/engine.ts';
import type { MysteryCase } from '../mystery/engine.ts';
import { emptyProfile, applyDelivery } from '../../shared/progress.ts';
import { emptyBoard } from '../../shared/deduction.ts';
import type { MysterySession, VerdictRequest } from '../../shared/mystery-types.ts';

const app = new Hono();
app.route('/api/mystery', mystery);
app.route('/api/campaign', campaign);
app.route('/api/personal', personal);
app.route('/api/survival', survival);

async function call(method: string, path: string, body?: unknown): Promise<{ code: number; body: any }> {
  const init: RequestInit | undefined = body === undefined
    ? undefined
    : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  const res = await app.request(path, init);
  return { code: res.status, body: await res.json().catch(() => null) };
}
const GET = (path: string) => call('GET', path);
const POST = (path: string, body?: unknown) => call('POST', path, body ?? {});
const PUT = (path: string, body?: unknown) => call('PUT', path, body ?? {});

/** Optimal play plan (inspect everything free, ask only what the cheapest solution path needs),
 *  plus the engine-computed reference result for the same play. */
function optimalPlay(c: MysteryCase): { steps: Array<{ kind: 'inspect' | 'ask'; id: string }>; req: VerdictRequest; expected: { reveal: any; session: MysterySession } } {
  const steps: Array<{ kind: 'inspect' | 'ask'; id: string }> = [];
  for (const e of c.evidence) if (!e.unlockedBy) steps.push({ kind: 'inspect', id: e.id });
  const need = new Set<string>();
  const pairs: Array<[string, string]> = [];
  for (const r of c.solution.decisive) if (r.startsWith('q:')) need.add(r.slice(2));
  for (const k of c.solution.contradictions) {
    const cheapest = [...k.pairs].sort((a, b) => a.filter((r) => r.startsWith('q:') && !need.has(r.slice(2))).length - b.filter((r) => r.startsWith('q:') && !need.has(r.slice(2))).length)[0]!;
    for (const r of cheapest) if (r.startsWith('q:')) need.add(r.slice(2));
    pairs.push(cheapest as [string, string]);
  }
  for (const q of need) steps.push({ kind: 'ask', id: q });
  const req: VerdictRequest = { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: c.solution.decisive, contradictions: pairs };
  let s = newSession(c);
  for (const st of steps) {
    const r = st.kind === 'inspect' ? inspect(c, s, st.id) : ask(c, s, st.id);
    assert.ok(r.ok, `reference play ${st.kind} ${st.id}: ${r.ok ? '' : r.message}`);
    s = r.session;
  }
  const out = deliver(c, s, req);
  assert.ok(out.ok, 'reference verdict must deliver');
  return { steps, req, expected: out };
}

async function playViaApi(base: string, steps: Array<{ kind: 'inspect' | 'ask'; id: string }>): Promise<void> {
  for (const st of steps) {
    const r = await POST(`${base}/${st.kind}`, { id: st.id });
    assert.equal(r.code, 200, `${st.kind} ${st.id}: ${JSON.stringify(r.body)}`);
    assert.equal(r.body.status, 'ok', `${st.kind} ${st.id}: ${JSON.stringify(r.body)}`);
  }
}

const DAILY = MYSTERIES[0]!;
const C1 = CAMPAIGN_CASES[CAMPAIGN.order[0]!.caseId]!; // mystery-122

beforeEach(() => { reset(); setUser('alice'); });

// ---------- server-authoritative scoring (brief part 3) ----------

test('daily verdict: the server computes the score; spoofed client fields are ignored', async () => {
  const { steps, req, expected } = optimalPlay(DAILY);
  await playViaApi(`/api/mystery/${DAILY.id}`, steps);
  const r = await POST(`/api/mystery/${DAILY.id}/verdict`, {
    ...req,
    score: 999999, xp: 999999, verdictCorrect: true, username: 'bob', userId: 'bob',
    breakdown: { total: 1 }, profile: { xp: 999999 }, solved: true,
  });
  assert.equal(r.code, 200, JSON.stringify(r.body));
  assert.equal(r.body.reveal.breakdown.total, expected.reveal.breakdown.total, 'score must come from the server engine');
  assert.deepEqual(r.body.reveal.breakdown, expected.reveal.breakdown);
  assert.equal(r.body.reveal.verdictCorrect, expected.reveal.verdictCorrect);
  assert.notEqual(r.body.reveal.breakdown.total, 999999);
  // The profile XP granted is the server-computed one.
  const hub = await GET('/api/mystery/hub');
  const prof = applyDelivery(emptyProfile(), {
    total: expected.reveal.breakdown.total, verdictCorrect: expected.reveal.verdictCorrect,
    contradictionsFound: expected.reveal.breakdown.contradictionsFound,
    contradictionsTotal: expected.reveal.breakdown.contradictionsTotal,
    questionsUsed: steps.filter((s) => s.kind === 'ask').length, stamp: DAILY.stamp?.id ?? DAILY.id,
  }, '2026-12-02');
  assert.equal(hub.body.profile.xp, prof.profile.xp, 'hub XP must be the server-applied delivery');
  assert.equal(hub.body.profile.xp, r.body.reveal.progress.xp);
  assert.notEqual(hub.body.profile.xp, 999999);
  // The spoofed username gained nothing.
  setUser('bob');
  const bobHub = await GET('/api/mystery/hub');
  assert.equal(bobHub.body.profile.played, 0, 'a client-sent username must not receive rewards');
  assert.equal(bobHub.body.profile.xp, 0);
});

test('wrong verdict: client claiming verdictCorrect:true still fails server-side', async () => {
  const { steps } = optimalPlay(DAILY);
  const wrong = DAILY.verdicts.find((v) => v.id !== DAILY.solution.verdictId)!;
  const wrongReason = DAILY.reasons.find((x) => x.id !== DAILY.solution.reasonId)!;
  await playViaApi(`/api/mystery/${DAILY.id}`, steps);
  const req: VerdictRequest = { verdictId: wrong.id, reasonId: wrongReason.id, support: DAILY.solution.decisive, contradictions: [] };
  let s = newSession(DAILY);
  for (const st of steps) { const r = st.kind === 'inspect' ? inspect(DAILY, s, st.id) : ask(DAILY, s, st.id); assert.ok(r.ok); s = r.session; }
  const expected = deliver(DAILY, s, req);
  assert.ok(expected.ok);
  assert.equal(expected.reveal.verdictCorrect, false);
  const r = await POST(`/api/mystery/${DAILY.id}/verdict`, { ...req, verdictCorrect: true, score: 5000 });
  assert.equal(r.code, 200);
  assert.equal(r.body.reveal.verdictCorrect, false, 'client flag must not flip the verdict');
  assert.equal(r.body.reveal.breakdown.total, expected.reveal.breakdown.total);
});

test('correct verdict with incomplete evidence scores exactly as the engine scores it', async () => {
  for (const e of DAILY.evidence) {
    if (e.unlockedBy) continue;
    const r = await POST(`/api/mystery/${DAILY.id}/inspect`, { id: e.id });
    assert.equal(r.code, 200);
  }
  const support = DAILY.solution.decisive.filter((x) => x.startsWith('e:'));
  const req: VerdictRequest = { verdictId: DAILY.solution.verdictId, reasonId: DAILY.solution.reasonId, support, contradictions: [] };
  let s = newSession(DAILY);
  for (const e of DAILY.evidence) { if (e.unlockedBy) continue; const r = inspect(DAILY, s, e.id); assert.ok(r.ok); s = r.session; }
  const expected = deliver(DAILY, s, req);
  assert.ok(expected.ok);
  const r = await POST(`/api/mystery/${DAILY.id}/verdict`, req);
  assert.equal(r.code, 200, JSON.stringify(r.body));
  assert.equal(r.body.reveal.breakdown.total, expected.reveal.breakdown.total);
});

test('invalid evidence selection and malformed verdicts are rejected (daily and campaign)', async () => {
  const r1 = await POST(`/api/mystery/${DAILY.id}/verdict`, { verdictId: DAILY.solution.verdictId, reasonId: DAILY.solution.reasonId, support: ['e:never-inspected'], contradictions: [] });
  assert.equal(r1.code, 400);
  const r2 = await POST(`/api/mystery/${DAILY.id}/verdict`, { verdictId: DAILY.solution.verdictId, reasonId: DAILY.solution.reasonId, support: [], contradictions: [['e:x', 'e:y']] });
  assert.equal(r2.code, 400);
  const r3 = await POST(`/api/mystery/${DAILY.id}/verdict`, { verdictId: 'nope', reasonId: 'nope', support: [], contradictions: [] });
  assert.equal(r3.code, 400);
  for (const bad of [{}, { verdictId: 'x' }, { verdictId: 'x', reasonId: 'y', support: 'no', contradictions: [] }]) {
    const r = await POST(`/api/mystery/${DAILY.id}/verdict`, bad);
    assert.equal(r.code, 400, JSON.stringify(bad));
    const rc = await POST(`/api/campaign/case/${C1.id}/verdict`, bad);
    assert.equal(rc.code, 400, `campaign ${JSON.stringify(bad)}`);
  }
  assert.equal((await POST(`/api/mystery/nope/verdict`, { verdictId: 'a', reasonId: 'b', support: [], contradictions: [] })).code, 404);
  assert.equal((await POST('/api/campaign/case/nope/verdict', { verdictId: 'a', reasonId: 'b', support: [], contradictions: [] })).code, 404);
});

test('duplicate verdict: 409, XP and weekly totals granted exactly once', async () => {
  const { steps, req, expected } = optimalPlay(DAILY);
  await playViaApi(`/api/mystery/${DAILY.id}`, steps);
  const first = await POST(`/api/mystery/${DAILY.id}/verdict`, req);
  assert.equal(first.code, 200);
  const again = await POST(`/api/mystery/${DAILY.id}/verdict`, req);
  assert.equal(again.code, 409, 'a second verdict must be refused');
  const hub = await GET('/api/mystery/hub');
  assert.equal(hub.body.profile.played, 1, 'played counted once');
  const wk = await redis.zRange(`mys:wk:${weekKey(Date.now())}`, 0, 99);
  const mine = wk.filter((m: { member: string }) => m.member === 'alice');
  assert.equal(mine.length, 1);
  assert.equal(mine[0]!.score, expected.reveal.breakdown.total, 'weekly score added once, not doubled');
  const n = Number(await redis.get(`mys:wkn:${weekKey(Date.now())}`));
  assert.equal(n, 1, 'weekly participant count incremented once');
});

test('concurrent verdicts: exactly one submission wins', async () => {
  const { steps, req, expected } = optimalPlay(DAILY);
  await playViaApi(`/api/mystery/${DAILY.id}`, steps);
  const [a, b] = await Promise.all([
    POST(`/api/mystery/${DAILY.id}/verdict`, req),
    POST(`/api/mystery/${DAILY.id}/verdict`, req),
  ]);
  const codes = [a.code, b.code].sort();
  assert.deepEqual(codes, [200, 409], `one wins, one is refused: ${JSON.stringify([a.code, b.code])}`);
  const hub = await GET('/api/mystery/hub');
  assert.equal(hub.body.profile.played, 1);
  const wk = await redis.zRange(`mys:wk:${weekKey(Date.now())}`, 0, 99);
  assert.equal(wk.find((m: { member: string }) => m.member === 'alice')!.score, expected.reveal.breakdown.total);
});

test('repeated requests are safe: re-asking a question never double-charges the budget', async () => {
  const q = DAILY.questions[0]!;
  const r1 = await POST(`/api/mystery/${DAILY.id}/ask`, { id: q.id });
  assert.equal(r1.code, 200);
  const left1 = r1.body.session.questionsLeft;
  const r2 = await POST(`/api/mystery/${DAILY.id}/ask`, { id: q.id });
  assert.equal(r2.code, 200);
  assert.equal(r2.body.session.questionsLeft, left1, 'repeat ask must be free');
  const i1 = await POST(`/api/mystery/${DAILY.id}/inspect`, { id: DAILY.evidence[0]!.id });
  const i2 = await POST(`/api/mystery/${DAILY.id}/inspect`, { id: DAILY.evidence[0]!.id });
  assert.equal(i2.body.session.notebook.length, i1.body.session.notebook.length, 'repeat inspect adds no duplicate notebook entry');
});

test('corrupted storage records fall back without losing the player', async () => {
  await redis.set(`mys:s:${DAILY.id}:alice`, 'not json {{{');
  const r = await GET(`/api/mystery/${DAILY.id}`);
  assert.equal(r.code, 200, 'corrupt session must not break the case load');
  assert.equal(r.body.session.notebook.length, 0, 'corrupt session falls back to a fresh one');
  await redis.set('mys:p:alice', '{"xp":');
  const hub = await GET('/api/mystery/hub');
  assert.equal(hub.code, 200);
  assert.equal(hub.body.profile.xp, 0, 'corrupt profile falls back to empty');
  await redis.set(`camp:s:${C1.id}:alice`, 'broken');
  const rc = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(rc.code, 200);
});

test('corrupted sessions in personal and survival modes never 500 (regression: unguarded JSON.parse)', async () => {
  // Personal adventure: corrupt the stored session mid-case.
  const ps = await GET('/api/personal/state');
  assert.equal(ps.code, 200, JSON.stringify(ps.body));
  const ev1 = ps.body.mystery?.evidence?.[0]?.id;
  assert.ok(ev1, 'personal case has evidence');
  assert.equal((await POST('/api/personal/inspect', { id: ev1 })).code, 200, 'inspect starts the persisted session');
  const psKey = keys().find((k) => k.startsWith('mys:ps:alice:'));
  assert.ok(psKey, 'a personal session key exists once the case is active');
  await redis.set(psKey!, 'not json at all');
  const ps2 = await GET('/api/personal/state');
  assert.equal(ps2.code, 200, 'personal state must survive a corrupted session record');
  // Survival run: same for the per-case session record.
  const sv = await GET('/api/survival/state');
  assert.equal(sv.code, 200, JSON.stringify(sv.body));
  const sev = sv.body.mystery?.evidence?.[0]?.id;
  assert.ok(sev, 'survival case has evidence');
  assert.equal((await POST('/api/survival/inspect', { id: sev })).code, 200, 'inspect starts the persisted session');
  const svKey = keys().find((k) => k.startsWith('survival:alice:s:'));
  assert.ok(svKey, 'a survival session key exists once the run is active');
  await redis.set(svKey!, '{broken');
  const sv2 = await GET('/api/survival/state');
  assert.equal(sv2.code, 200, 'survival state must survive a corrupted session record');
  // And a corrupted reveal record must not break a finished case view.
  const { steps, req } = optimalPlay(DAILY);
  await playViaApi(`/api/mystery/${DAILY.id}`, steps);
  assert.equal((await POST(`/api/mystery/${DAILY.id}/verdict`, req)).code, 200);
  await redis.set(`mys:r:${DAILY.id}:alice`, 'garbage{');
  const d2 = await GET(`/api/mystery/${DAILY.id}`);
  assert.equal(d2.code, 200, 'a corrupted reveal must not break the case view');
});

// ---------- authentication and two-profile isolation (brief part 4) ----------

test('identity comes from Reddit context only: anonymous players cannot mutate', async () => {
  setUser('anonymous');
  assert.equal((await POST(`/api/mystery/${DAILY.id}/ask`, { id: DAILY.questions[0]!.id })).code, 401);
  assert.equal((await POST(`/api/mystery/${DAILY.id}/inspect`, { id: DAILY.evidence[0]!.id })).code, 401);
  assert.equal((await POST(`/api/mystery/${DAILY.id}/verdict`, { verdictId: 'a', reasonId: 'b', support: [], contradictions: [] })).code, 401);
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: 'weights' })).code, 401);
  assert.equal((await POST(`/api/campaign/case/${C1.id}/verdict`, { verdictId: 'a', reasonId: 'b', support: [], contradictions: [] })).code, 401);
  assert.equal((await POST('/api/campaign/choice', { choiceId: 'x', setsFlag: 'y' })).code, 401);
});

test('two profiles share the daily case but never their worlds', async () => {
  // Same daily case for both accounts on the same date.
  const hubA = await GET('/api/mystery/hub');
  setUser('bob');
  const hubB = await GET('/api/mystery/hub');
  assert.equal(hubA.body.today.id, hubB.body.today.id, 'shared daily case must be identical');
  setUser('alice');

  // Alice investigates both the daily case and campaign case 1, and saves her deduction board.
  const dailySteps = optimalPlay(DAILY).steps.slice(0, 4);
  await playViaApi(`/api/mystery/${DAILY.id}`, dailySteps);
  const campSteps = optimalPlay(C1).steps.slice(0, 4);
  await playViaApi(`/api/campaign/case/${C1.id}`, campSteps);
  const boardPut = await PUT(`/api/campaign/case/${C1.id}/board`, { board: emptyBoard(C1.id) });
  assert.equal(boardPut.code, 200, JSON.stringify(boardPut.body));
  const boardA = await GET(`/api/campaign/case/${C1.id}/board`);
  assert.notEqual(boardA.body.board, null, 'Alice has her stored board');

  setUser('bob');
  const dailyB = await GET(`/api/mystery/${DAILY.id}`);
  assert.equal(dailyB.body.session.notebook.length, 0, 'daily session must not leak across accounts');
  assert.equal(dailyB.body.session.inspected.length, 0);
  const caseB = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(caseB.body.session.notebook.length, 0, 'campaign session must not leak across accounts');
  assert.equal(caseB.body.reveal, undefined, "another account's reveal is never served");
  const stateB = await GET('/api/campaign/state');
  assert.equal(stateB.body.view.steps.find((s: any) => s.caseId === C1.id).state, 'available', "Bob has not solved Alice's case");
  assert.equal(stateB.body.allSeals, false);
  const boardB = await GET(`/api/campaign/case/${C1.id}/board`);
  assert.equal(boardB.body.board, null, 'boards are per-player');
  const hubB2 = await GET('/api/mystery/hub');
  assert.equal(hubB2.body.profile.played, 0, 'XP and progress are per-account');

  // Bob plays the same case independently; Alice's session is untouched.
  const bobSteps = optimalPlay(C1).steps.slice(0, 2);
  await playViaApi(`/api/campaign/case/${C1.id}`, bobSteps);
  const caseB2 = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(caseB2.body.session.inspected.length, 2, 'Bob builds his own session');
  setUser('alice');
  const caseA2 = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(caseA2.body.session.inspected.length, 4, 'Alice keeps her own session');
});

test('client-provided identity fields cannot redirect a reward to another player', async () => {
  const { steps, req } = optimalPlay(DAILY);
  await playViaApi(`/api/mystery/${DAILY.id}`, steps);
  const r = await POST(`/api/mystery/${DAILY.id}/verdict`, { ...req, username: 'bob', user: 'bob', as: 'bob' });
  assert.equal(r.code, 200);
  setUser('bob');
  const hubB = await GET('/api/mystery/hub');
  assert.equal(hubB.body.profile.played, 0);
  const dailyB = await GET(`/api/mystery/${DAILY.id}`);
  assert.equal(dailyB.body.reveal, undefined, "Bob must not receive Alice's reveal");
});

test('campaign replay never rescores and never double-grants rewards', async () => {
  const { steps, req } = optimalPlay(C1);
  await playViaApi(`/api/campaign/case/${C1.id}`, steps);
  const first = await POST(`/api/campaign/case/${C1.id}/verdict`, req);
  assert.equal(first.code, 200, JSON.stringify(first.body));
  assert.equal(first.body.campaign.justSolved, true);
  const stateAfterSolve = (await GET('/api/campaign/state')).body;
  // Replay with a fresh session and deliver the correct verdict again.
  const replay = await GET(`/api/campaign/case/${C1.id}?replay=1`);
  assert.equal(replay.body.session.done, false);
  await playViaApi(`/api/campaign/case/${C1.id}`, steps);
  const second = await POST(`/api/campaign/case/${C1.id}/verdict`, req);
  assert.equal(second.code, 200);
  assert.equal(second.body.campaign.justSolved, false, 'a replayed solve grants nothing new');
  assert.equal(second.body.campaign.pageRecovered, null);
  const stateAfterReplay = (await GET('/api/campaign/state')).body;
  assert.equal(JSON.stringify(stateAfterReplay.mastery), JSON.stringify(stateAfterSolve.mastery), 'mastery unchanged by replay');
  assert.equal(JSON.stringify(stateAfterReplay.view.steps), JSON.stringify(stateAfterSolve.view.steps), 'campaign steps unchanged by replay');
});

// ---------- campaign gating, puzzle authority, choice forgery (brief part 6) ----------

test('locked and unknown campaign content refuses access', async () => {
  const finale = CAMPAIGN.order[CAMPAIGN.order.length - 1]!.caseId;
  assert.equal((await GET(`/api/campaign/case/${finale}`)).code, 403, 'the finale starts locked');
  assert.equal((await POST(`/api/campaign/case/${finale}/verdict`, { verdictId: 'a', reasonId: 'b', support: [], contradictions: [] })).code, 403);
  assert.equal((await POST(`/api/campaign/case/${finale}/inspect`, { id: 'x' })).code, 403);
  assert.equal((await GET('/api/campaign/case/nope')).code, 404);
});

test('puzzle answers are server-checked; forged flags and premature solves change nothing', async () => {
  const scaleKey = JSON.parse(readFileSync(new URL('../mystery/puzzles-v3/scale.json', import.meta.url), 'utf8')) as { answer: string; items: Array<{ id: string }> };
  const puzzleId = 'scale-mystery-122';
  // Too early: required evidence not inspected, even with the right answer.
  const early = await POST(`/api/campaign/case/${C1.id}/puzzle/${puzzleId}`, { answer: { pick: scaleKey.answer } });
  assert.equal(early.code, 400, 'solving before the evidence must fail even with the right answer');
  // Forged flag/solved payloads are meaningless to the server.
  const forged = await POST(`/api/campaign/case/${C1.id}/puzzle/${puzzleId}`, { answer: { solved: true, flag: CAMPAIGN.palaceGate.flag, flags: [CAMPAIGN.palaceGate.flag], pick: 'none' } });
  assert.ok(forged.code === 400 || forged.body.solved !== true, 'no client payload may set puzzle state or flags');
  const st0 = (await GET('/api/campaign/state')).body;
  assert.equal(st0.view.palaceOpen, false, 'palace stays closed');
  // Wrong answer after the evidence: not solved, no state change.
  const insp = await POST(`/api/campaign/case/${C1.id}/inspect`, { id: 'weights' });
  assert.equal(insp.code, 200);
  const wrongId = scaleKey.items.find((i) => i.id !== scaleKey.answer)!.id;
  const wrong = await POST(`/api/campaign/case/${C1.id}/puzzle/${puzzleId}`, { answer: { pick: wrongId } });
  assert.equal(wrong.code, 200);
  assert.equal(wrong.body.solved, false, 'wrong pick must not solve');
  assert.equal(wrong.body.session.puzzles?.[puzzleId] ?? false, false);
  // The bench judges only weights that have been on the scale (anti-guessing): weigh it first.
  const w = await POST(`/api/campaign/case/${C1.id}/puzzle/${puzzleId}`, { answer: { weigh: { left: [scaleKey.answer], right: ['ref-4'] } } });
  assert.equal(w.code, 200);
  // Right answer: solved server-side.
  const right = await POST(`/api/campaign/case/${C1.id}/puzzle/${puzzleId}`, { answer: { pick: scaleKey.answer } });
  assert.equal(right.code, 200);
  assert.equal(right.body.solved, true);
  assert.equal(right.body.session.puzzles[puzzleId], true);
});

test('campaign choices cannot be forged or played out of turn', async () => {
  const spec = CAMPAIGN.choices[0]!;
  const r = await POST('/api/campaign/choice', { choiceId: spec.id, setsFlag: spec.options[0]!.setsFlag });
  assert.equal(r.code, 400, 'a choice that is not pending must be refused');
  const r2 = await POST('/api/campaign/choice', { choiceId: 'nope', setsFlag: 'palace_open' });
  assert.equal(r2.code, 400);
  const st = (await GET('/api/campaign/state')).body;
  assert.equal(st.view.palaceOpen, false);
});

// ---------- answer-key and hidden-truth leakage (brief part 6) ----------

test('client payloads never contain solutions, answer keys or hidden truths', () => {
  const needles = (c: MysteryCase): string[] => {
    const out = ['"solution"', '"answerOrder"', '"plaintext"', '"correctVerdict"', c.solution.truth.slice(0, 40)];
    if (c.cipher) out.push(c.cipher.plaintext.slice(0, 12));
    if (c.fragmentPuzzle) out.push(c.fragmentPuzzle.plaintext.slice(0, 12));
    return out;
  };
  for (const c of [...MYSTERIES, ...Object.values(CAMPAIGN_CASES)]) {
    const pub = JSON.stringify(toPublic(c, NO_FLAGS, 1234));
    for (const n of needles(c)) assert.ok(!pub.includes(n), `${c.id} leaks ${n.slice(0, 30)}`);
  }
});

test('served API responses carry no solution material (daily + campaign)', async () => {
  const d = await GET(`/api/mystery/${DAILY.id}`);
  const djson = JSON.stringify(d.body);
  for (const n of ['"solution"', '"plaintext"', '"answerOrder"', DAILY.solution.truth.slice(0, 40)]) {
    assert.ok(!djson.includes(n), `daily payload leaks ${n.slice(0, 30)}`);
  }
  const c = await GET(`/api/campaign/case/${C1.id}`);
  const cjson = JSON.stringify(c.body);
  for (const n of ['"solution"', '"plaintext"', '"answerOrder"', C1.solution.truth.slice(0, 40)]) {
    assert.ok(!cjson.includes(n), `campaign payload leaks ${n.slice(0, 30)}`);
  }
  // The cipher case keeps its plaintext out of the payload even after its gate evidence is inspected.
  const cipherCase = Object.values(CAMPAIGN_CASES).find((x) => x.cipher);
  assert.ok(cipherCase, 'a cipher case exists in the campaign');
  const pub = JSON.stringify(toPublic(cipherCase!, NO_FLAGS, 7, { ...newSession(cipherCase!), inspected: cipherCase!.evidence.map((e) => e.id) }));
  assert.ok(!pub.includes(cipherCase!.cipher!.plaintext.slice(0, 12)), 'cipher plaintext must never ship');
});

// ---------- persistence (brief part 7, server-side half) ----------

test('oversized payloads are refused cleanly (no 500, no partial writes)', async () => {
  const huge = 'x'.repeat(1_000_000);
  const many = Array.from({ length: 10000 }, (_, i) => `e:${i}`);
  // Giant strings and arrays in a verdict: validation must reject, not crash.
  const v1 = await POST(`/api/mystery/${DAILY.id}/verdict`, { verdictId: huge, reasonId: huge, support: [], contradictions: [] });
  assert.equal(v1.code, 400, `giant id: ${v1.code}`);
  const v2 = await POST(`/api/mystery/${DAILY.id}/verdict`, { verdictId: DAILY.solution.verdictId, reasonId: DAILY.solution.reasonId, support: many, contradictions: [] });
  assert.equal(v2.code, 400, `10k support: ${v2.code}`);
  const v3 = await POST(`/api/campaign/case/${C1.id}/verdict`, { verdictId: huge, reasonId: huge, support: many, contradictions: many.map((x) => [x, x]) });
  assert.equal(v3.code, 400, `campaign giant: ${v3.code}`);
  // Giant ids on read/mutation endpoints.
  assert.equal((await POST(`/api/mystery/${DAILY.id}/inspect`, { id: huge })).code, 400);
  assert.equal((await POST(`/api/mystery/${DAILY.id}/ask`, { id: huge })).code, 400);
  // A truncated body is a parse failure, not a 500.
  const res = await app.request(`/api/mystery/${DAILY.id}/verdict`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"verdictId":' });
  assert.ok([400, 422].includes(res.status), `truncated json: ${res.status}`);
  // Nothing was written: the player still has no verdict.
  const after = await GET(`/api/mystery/${DAILY.id}`);
  assert.equal(after.body.session.done, false);
});

test('progress persists across reloads and re-login without duplication', async () => {
  const steps = optimalPlay(C1).steps.slice(0, 3);
  await playViaApi(`/api/campaign/case/${C1.id}`, steps);
  const before = (await GET(`/api/campaign/case/${C1.id}`)).body.session;
  // Simulate closing and reopening Reddit (fresh request) and logging out/in (same username returns).
  setUser('anonymous');
  setUser('alice');
  const after = (await GET(`/api/campaign/case/${C1.id}`)).body.session;
  assert.deepEqual(after.notebook, before.notebook, 'session survives reload and re-login');
  assert.deepEqual(after.inspected, before.inspected);
});
