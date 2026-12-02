/** Route-level persistence and recovery tests (brief part 7).
 *  Same harness as security.test.ts: REAL Hono routes over the in-memory Devvit fake.
 *  Covers: reload mid-investigation, interrupted investigations, repeated requests,
 *  logout/login (account-keyed storage), daily rollover, and campaign completion restore.
 *  Concurrent-submission and duplicate-reward cases live in security.test.ts. */
import { beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { mystery } from './mystery.ts';
import { campaign } from './campaign.ts';
import { personal } from './personal.ts';
import { reset, setUser } from '../../../tools/fake-devvit.ts';
import { MYSTERIES, mysteryForDay, mysteryIndexForDay, MYSTERY_EPOCH_MS } from '../mystery/registry.ts';
import { CAMPAIGN, CAMPAIGN_CASES } from '../mystery/campaign.ts';
import { ask, deliver, inspect, newSession } from '../mystery/engine.ts';
import type { MysteryCase } from '../mystery/engine.ts';
import { caseById } from '../mystery/procedural.ts';
import type { VerdictRequest } from '../../shared/mystery-types.ts';

const app = new Hono();
app.route('/api/mystery', mystery);
app.route('/api/campaign', campaign);
app.route('/api/personal', personal);

async function call(method: string, path: string, body?: unknown): Promise<{ code: number; body: any }> {
  const init: RequestInit | undefined = body === undefined
    ? undefined
    : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  const res = await app.request(path, init);
  return { code: res.status, body: await res.json().catch(() => null) };
}
const GET = (path: string) => call('GET', path);
const POST = (path: string, body?: unknown) => call('POST', path, body ?? {});

/** Optimal play plan, computed independently through the engine. */
function optimalPlay(c: MysteryCase): { steps: Array<{ kind: 'inspect' | 'ask'; id: string }>; req: VerdictRequest } {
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
  return { steps, req: { verdictId: c.solution.verdictId, reasonId: c.solution.reasonId, support: c.solution.decisive, contradictions: pairs } };
}

async function playViaApi(base: string, steps: Array<{ kind: 'inspect' | 'ask'; id: string }>): Promise<void> {
  for (const st of steps) {
    const r = await POST(`${base}/${st.kind}`, { id: st.id });
    assert.equal(r.code, 200, `${st.kind} ${st.id}: ${JSON.stringify(r.body)}`);
    assert.equal(r.body.status, 'ok', `${st.kind} ${st.id}: ${JSON.stringify(r.body)}`);
  }
}

const C1 = CAMPAIGN_CASES[CAMPAIGN.order[0]!.caseId]!; // mystery-122

beforeEach(() => { reset(); setUser('alice'); });

test('daily: a mid-investigation reload restores every inspected card and spent question', async () => {
  const c = MYSTERIES[0]!;
  const free = c.evidence.filter((e) => !e.unlockedBy).slice(0, 2);
  assert.ok(free.length >= 2, 'test case needs two free evidence cards');
  const q = c.solution.decisive.find((r) => r.startsWith('q:'))!.slice(2);
  for (const e of free) assert.equal((await POST(`/api/mystery/${c.id}/inspect`, { id: e.id })).code, 200);
  assert.equal((await POST(`/api/mystery/${c.id}/ask`, { id: q })).code, 200);
  // "Reload": a fresh GET, no client-held state.
  const r = await GET(`/api/mystery/${c.id}`);
  assert.equal(r.code, 200);
  assert.equal(r.body.status, 'ok');
  assert.deepEqual([...r.body.session.inspected].sort(), free.map((e) => e.id).sort());
  assert.deepEqual(r.body.session.asked, [q]);
  assert.equal(r.body.session.questionsLeft, c.questionBudget - 1);
  assert.equal(r.body.session.done, false);
});

test('daily: repeated requests are idempotent (no double charge, no duplicate entries)', async () => {
  const c = MYSTERIES[0]!;
  const e = c.evidence.find((x) => !x.unlockedBy)!;
  const q = c.solution.decisive.find((r) => r.startsWith('q:'))!.slice(2);
  for (let i = 0; i < 3; i++) assert.equal((await POST(`/api/mystery/${c.id}/inspect`, { id: e.id })).code, 200);
  for (let i = 0; i < 3; i++) assert.equal((await POST(`/api/mystery/${c.id}/ask`, { id: q })).code, 200);
  const r = await GET(`/api/mystery/${c.id}`);
  assert.deepEqual(r.body.session.inspected, [e.id]);
  assert.deepEqual(r.body.session.asked, [q]);
  assert.equal(r.body.session.questionsLeft, c.questionBudget - 1, 're-asking a question must stay free');
});

test('daily: progress is keyed to the account across logout/login, invisible to others', async () => {
  const c = MYSTERIES[0]!;
  const e = c.evidence.find((x) => !x.unlockedBy)!;
  await POST(`/api/mystery/${c.id}/inspect`, { id: e.id });
  // Another account (or logged-out "anonymous") sees none of it.
  setUser('bob');
  const bob = await GET(`/api/mystery/${c.id}`);
  assert.deepEqual(bob.body.session.inspected, []);
  // "Log back in" as alice: the investigation is exactly where she left it.
  setUser('alice');
  const back = await GET(`/api/mystery/${c.id}`);
  assert.deepEqual(back.body.session.inspected, [e.id]);
});

test('daily rollover: a solved case moves to the archive and the new day starts fresh', async () => {
  const day0 = MYSTERY_EPOCH_MS + 3 * 86400000 + 3600000; // a fixed in-rotation day, an hour in
  const today = mysteryForDay(day0);
  const tomorrow = mysteryForDay(day0 + 86400000);
  assert.notEqual(today.id, tomorrow.id, 'test setup: consecutive days must rotate');
  const clock = mock.method(Date, 'now', () => day0);
  try {
    const { steps, req } = optimalPlay(today);
    await playViaApi(`/api/mystery/${today.id}`, steps);
    const v = await POST(`/api/mystery/${today.id}/verdict`, req);
    assert.equal(v.code, 200, JSON.stringify(v.body));
    assert.equal(v.body.reveal.verdictCorrect, true);
    const score = v.body.reveal.breakdown.total;
    const hub0 = await GET('/api/mystery/hub');
    assert.equal(hub0.body.today.id, today.id);
    assert.equal(hub0.body.today.done, true);
    assert.equal(hub0.body.today.score, score);
    // Roll the clock forward one day: a fresh hub load.
    clock.mock.mockImplementation(() => day0 + 86400000);
    const hub1 = await GET('/api/mystery/hub');
    assert.equal(hub1.body.today.id, tomorrow.id, 'the new daily case must be served');
    assert.equal(hub1.body.today.done, false, 'the new case starts unplayed');
    const old = hub1.body.archive.find((x: any) => x.id === today.id);
    assert.ok(old, 'yesterday’s case stays available in the archive');
    assert.equal(old.done, true);
    assert.equal(old.score, score, 'the archived score survives the rollover');
    // The archived case still loads with its reveal after the rollover.
    const replay = await GET(`/api/mystery/${today.id}`);
    assert.equal(replay.code, 200);
    assert.equal(replay.body.session.done, true);
    assert.equal(replay.body.reveal.breakdown.total, score);
    // The new case has a clean session.
    const fresh = await GET(`/api/mystery/${tomorrow.id}`);
    assert.equal(fresh.body.session.done, false);
    assert.deepEqual(fresh.body.session.inspected, []);
  } finally {
    clock.mock.restore();
  }
});

test('personal: an interrupted adventure resumes, completes, and advances across reloads', async () => {
  // First load assigns the adventure.
  const s0 = await GET('/api/personal/state');
  assert.equal(s0.code, 200);
  assert.ok(s0.body.mystery, `a personal case must be assigned: ${JSON.stringify(s0.body)}`);
  const curId = s0.body.mystery.id as string;
  const mc = caseById(curId);
  assert.ok(mc, `assigned case ${curId} must resolve`);
  // Interrupt after one inspection: reload must show the same case and the same card.
  const e = mc.evidence.find((x) => !x.unlockedBy)!;
  assert.equal((await POST('/api/personal/inspect', { id: e.id })).code, 200);
  const s1 = await GET('/api/personal/state');
  assert.equal(s1.body.mystery.id, curId, 'the assigned case is stable across refresh');
  assert.ok(s1.body.session.inspected.includes(e.id));
  // Complete it "in another sitting".
  const { steps, req } = optimalPlay(mc);
  await playViaApi('/api/personal', steps);
  const v = await POST('/api/personal/verdict', req);
  assert.equal(v.code, 200, JSON.stringify(v.body));
  assert.equal(v.body.reveal.verdictCorrect, true);
  const score = v.body.reveal.breakdown.total;
  // Reload: finished state and reveal are restored; nothing is lost.
  const s2 = await GET('/api/personal/state');
  assert.equal(s2.body.mystery.id, curId);
  assert.equal(s2.body.session.done, true);
  assert.equal(s2.body.reveal.breakdown.total, score, 'the stored score survives reload');
  assert.equal(s2.body.world.history.length, 1);
  assert.equal(s2.body.world.history[0].score, score);
  // A duplicate verdict submission does not double-count (409 already closed or replay, never a second reward).
  const again = await POST('/api/personal/verdict', req);
  assert.ok(again.code === 409 || again.code === 200, `unexpected ${again.code}`);
  const s3 = await GET('/api/personal/state');
  assert.equal(s3.body.reveal.breakdown.total, score, 'score unchanged after a repeated verdict');
  assert.equal(s3.body.world.history.length, 1, 'history records the case exactly once');
  // The story decision is required before advancing; it persists too.
  const dec = await POST('/api/personal/decide', { choice: 'mercy' });
  assert.equal(dec.code, 200, JSON.stringify(dec.body));
  assert.equal((await POST('/api/personal/decide', { choice: 'firm' })).code, 409, 'the decision is made exactly once');
  // Advancing assigns a different case.
  const nx = await POST('/api/personal/next');
  assert.equal(nx.code, 200, JSON.stringify(nx.body));
  const s4 = await GET('/api/personal/state');
  assert.ok(s4.body.mystery);
  assert.notEqual(s4.body.mystery.id, curId);
});

test('campaign: a solved case restores fully after closing and reopening the app', async () => {
  const { steps, req } = optimalPlay(C1);
  // Mid-case interruption: reload shows the spent steps.
  const free = C1.evidence.filter((e) => !e.unlockedBy).slice(0, 1);
  assert.equal((await POST(`/api/campaign/case/${C1.id}/inspect`, { id: free[0]!.id })).code, 200);
  const mid = await GET(`/api/campaign/case/${C1.id}`);
  assert.ok(mid.body.session.inspected.includes(free[0]!.id), 'mid-case progress restored');
  await playViaApi(`/api/campaign/case/${C1.id}`, steps);
  const v = await POST(`/api/campaign/case/${C1.id}/verdict`, req);
  assert.equal(v.code, 200, JSON.stringify(v.body));
  assert.equal(v.body.reveal.verdictCorrect, true);
  const score = v.body.reveal.breakdown.total;
  // "Close and reopen": fresh state load shows the case done, page collected, no replay.
  const st = await GET('/api/campaign/state');
  assert.equal(st.code, 200);
  const step1 = st.body.view.steps.find((s: any) => s.caseId === C1.id);
  assert.equal(step1.state, 'done');
  assert.equal(st.body.view.steps.filter((s: any) => s.state === 'done').length, 1);
  assert.ok(st.body.book.progress.recovered >= 1, 'the Book of Wisdom page persists');
  const reload = await GET(`/api/campaign/case/${C1.id}`);
  assert.equal(reload.body.session.done, true);
  assert.equal(reload.body.reveal.breakdown.total, score, 'the stored reveal survives reload');
  // A repeated verdict after reload never rescores (rejected, engine-level).
  const dup = await POST(`/api/campaign/case/${C1.id}/verdict`, req);
  assert.ok(dup.code === 400 || dup.code === 409, `unexpected ${dup.code}`);
  assert.equal(dup.body.status, 'error');
  const st2 = await GET('/api/campaign/state');
  assert.equal(st2.body.view.steps.filter((s: any) => s.state === 'done').length, 1);
});
