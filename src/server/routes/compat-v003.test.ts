/** v0.0.3 -> v0.1.5 data compatibility (daily game).
 *  Baseline: commit d11aa5e, the tree `devvit upload` built as v0.0.3 on Dec 1 22:26.
 *  Source of that identification: agent transcript timing (commit/push 22:26:06, upload
 *  22:26:28, install 22:27:46), not a build hash. Confidence: high, indirect.
 *
 *  ALL DATA HERE IS SYNTHETIC. Records are written by hand in the exact key shapes of
 *  d11aa5e's store.ts, into the in-memory Devvit fake. Real Redis is never touched.
 *  What it proves: the current routes read old records, never rewrite or rename them,
 *  never double-award points, and new key families do not collide with old ones. */
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { api } from './api.ts';
import { keys, redis, reset, setUser } from '../../../tools/fake-devvit.ts';
import { CASES } from '../../shared/content.ts';

const app = new Hono();
app.route('/api', api);

async function call(method: string, path: string, body?: unknown): Promise<{ code: number; body: any }> {
  const init = body === undefined ? undefined : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  const res = await app.request(path, init);
  return { code: res.status, body: await res.json().catch(() => null) };
}

// d11aa5e key families for the daily game (store.ts): the complete list.
const OLD_PREFIXES = ['postcase:', 'lock:', 'uans:', 'votes:', 'reasons:', 'udays:', 'daypost:', 'posted'];
// Families added after d11aa5e (grep of src/server at HEAD).
const NEW_PREFIXES = ['mys:', 'camp:', 'hoot:', 'survival:', 'duel:', 'rl:m:'];

const C = CASES[0]!; // case-001
const WRONG = C.options.find((o) => o.id !== C.answer)!.id;

async function seedV003(): Promise<void> {
  await redis.set('postcase:t3_dev', JSON.stringify({ caseId: C.id, date: '2026-12-02' }));
  await redis.set('daypost:2026-12-02', 't3_dev');
  await redis.hSet('posted', { [C.id]: '2026-12-02' });
  await redis.hSet(`uans:${C.id}`, { alice: C.answer, bob: WRONG });
  await redis.hSet(`votes:${C.id}`, { [C.answer]: '1', [WRONG]: '1' });
  await redis.hSet(`reasons:${C.id}`, { logic: '1', gut: '1' });
  await redis.hSet('udays:alice', { '2026-12-01': '1', '2026-12-02': '1' });
  await redis.hSet('udays:bob', { '2026-12-02': '1' });
  await redis.set(`lock:${C.id}:alice`, '1');
  await redis.set(`lock:${C.id}:bob`, '1');
}

const dump = async () => {
  const out: Record<string, unknown> = {};
  for (const k of keys().sort()) out[k] = await redis.get(k);
  for (const k of ['posted', `uans:${C.id}`, `votes:${C.id}`, `reasons:${C.id}`, 'udays:alice', 'udays:bob', 'udays:carol']) out['H:' + k] = await redis.hGetAll(k);
  return JSON.stringify(out);
};

beforeEach(() => { reset(); setUser('alice'); });

test('v0.0.3-shaped records are read: answered state, choice, correctness, votes, streak', async () => {
  await seedV003();
  const r = await call('GET', '/api/init');
  assert.equal(r.body.status, 'ok');
  assert.equal(r.body.answered, true);
  assert.equal(r.body.results.choice, C.answer);
  assert.equal(r.body.results.correct, true);
  assert.equal(r.body.results.totalVotes, 2);
  assert.deepEqual(r.body.results.answeredDates, ['2026-12-01', '2026-12-02']);
  setUser('bob');
  const b = await call('GET', '/api/init');
  assert.equal(b.body.results.choice, WRONG);
  assert.equal(b.body.results.correct, false, 'recorded answer keeps its meaning');
});

test('re-answering after update is a no-op: no duplicate vote, point, day or lock change', async () => {
  await seedV003();
  const before = await dump();
  for (let i = 0; i < 3; i++) {
    const r = await call('POST', '/api/answer', { caseId: C.id, choice: WRONG });
    assert.equal(r.code, 200);
    assert.equal(r.body.results.choice, C.answer, 'first recorded answer wins');
  }
  assert.equal(await dump(), before, 'state byte-identical after repeated answers');
});

test('new player after update adds exactly one vote in the old shape; old players untouched', async () => {
  await seedV003();
  setUser('carol');
  const [a, b] = await Promise.all([
    call('POST', '/api/answer', { caseId: C.id, choice: C.answer, reasoning: 'logic' }),
    call('POST', '/api/answer', { caseId: C.id, choice: C.answer, reasoning: 'logic' }),
  ]);
  assert.equal(a.code, 200); assert.equal(b.code, 200);
  const votes = await redis.hGetAll(`votes:${C.id}`);
  assert.equal(votes[C.answer], '2', 'one new vote only, concurrent double-submit counted once');
  assert.equal(votes[WRONG], '1');
  assert.deepEqual(await redis.hGetAll('udays:carol'), { '2026-12-02': '1' });
  assert.deepEqual(await redis.hGetAll('udays:alice'), { '2026-12-01': '1', '2026-12-02': '1' });
  assert.equal((await redis.hGetAll(`reasons:${C.id}`)).logic, '2');
  assert.equal(await redis.get(`lock:${C.id}:carol`), '1', 'lock keeps the v0.0.3 shape');
});

test('daily flow writes only v0.0.3 key families and never a new-family key', async () => {
  await seedV003();
  setUser('carol');
  await call('GET', '/api/init');
  await call('POST', '/api/answer', { caseId: C.id, choice: C.answer });
  const all = [...keys(), 'posted'];
  for (const k of all) {
    assert.ok(OLD_PREFIXES.some((p) => k.startsWith(p)), `unexpected daily key ${k}`);
    assert.ok(!NEW_PREFIXES.some((p) => k.startsWith(p)), `daily flow wrote new-family key ${k}`);
  }
});

test('no collision: no new key family prefix equals or contains an old prefix', () => {
  for (const n of NEW_PREFIXES) for (const o of OLD_PREFIXES) {
    assert.ok(!n.startsWith(o) && !o.startsWith(n), `${n} collides with ${o}`);
  }
});

test('idempotent seed and read: running the whole sequence twice gives the same state', async () => {
  await seedV003();
  await call('GET', '/api/init');
  const once = await dump();
  await seedV003();
  await call('GET', '/api/init');
  assert.equal(await dump(), once);
});

test('rollback shape check: after new-code writes, records still match the d11aa5e reader', async () => {
  await seedV003();
  setUser('carol');
  await call('POST', '/api/answer', { caseId: C.id, choice: WRONG, reasoning: 'gut' });
  // d11aa5e reads: postcase JSON {caseId,date}; hash fields as integer strings; udays value '1'; lock '1'.
  assert.deepEqual(Object.keys(JSON.parse((await redis.get('postcase:t3_dev'))!)).sort(), ['caseId', 'date']);
  for (const [, v] of Object.entries(await redis.hGetAll(`votes:${C.id}`))) assert.match(v, /^\d+$/);
  for (const [, v] of Object.entries(await redis.hGetAll(`reasons:${C.id}`))) assert.match(v, /^\d+$/);
  for (const [, v] of Object.entries(await redis.hGetAll('udays:carol'))) assert.equal(v, '1');
  assert.equal(await redis.get(`lock:${C.id}:carol`), '1');
});

test('case ids, order and answer ids are the v0.0.3 ones (rewording may not change them)', () => {
  const baseline = JSON.parse(readBaseline());
  assert.equal(CASES.length, baseline.length);
  CASES.forEach((c, i) => {
    assert.equal(c.id, baseline[i].id, 'case id/order');
    assert.equal(c.answer, baseline[i].answer, `${c.id} answer id`);
    assert.deepEqual(c.options.map((o) => o.id), baseline[i].options, `${c.id} option ids`);
  });
});

import { readFileSync } from 'node:fs';
function readBaseline(): string {
  return readFileSync(new URL('../../../docs/compat/v003-case-ids.json', import.meta.url), 'utf8');
}
