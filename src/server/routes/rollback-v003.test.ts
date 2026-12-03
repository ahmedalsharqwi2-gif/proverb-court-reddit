/** Rollback check: the REAL v0.0.3 store code (d11aa5e, checked out at /tmp/v003 by the release script)
 *  reads state written by the v0.1.5 routes. Skipped when the baseline worktree is absent.
 *  SYNTHETIC data, in-memory fake only. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Hono } from 'hono';
import { api } from './api.ts';
import { redis, reset, setUser } from '../../../tools/fake-devvit.ts';
import { CASES } from '../../shared/content.ts';

const OLD = process.env.V003_DIR ?? '/tmp/v003';
const have = existsSync(OLD + '/src/server/core/store.ts');

test('v0.0.3 store reads data written by the new build (rollback, no loss)', { skip: !have && 'no v0.0.3 worktree' }, async () => {
  reset();
  const app = new Hono(); app.route('/api', api);
  const C = CASES[0]!;
  await redis.set('postcase:t3_dev', JSON.stringify({ caseId: C.id, date: '2026-12-02' }));
  const wrong = C.options.find((o) => o.id !== C.answer)!.id;
  for (const [u, ch] of [['alice', C.answer], ['bob', wrong]] as const) {
    setUser(u);
    const r = await app.request('/api/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ caseId: C.id, choice: ch, reasoning: 'logic' }) });
    assert.equal(r.status, 200);
  }
  const oldStore: any = await import(OLD + '/src/server/core/store.ts');
  const oldCases: any = await import(OLD + '/src/shared/content.ts');
  const oc = oldCases.CASES[0];
  const res = await oldStore.buildResults(oc, 'alice', Date.UTC(2026, 11, 2, 12));
  assert.equal(res.choice, C.answer);
  assert.equal(res.correct, true);
  assert.equal(res.totalVotes, 2);
  assert.equal((await oldStore.buildResults(oc, 'bob', Date.UTC(2026, 11, 2, 12))).correct, false);
  assert.deepEqual(res.answeredDates, ['2026-12-02']);
  // old code answering again must be a duplicate (lock written by the new build is honoured)
  const dup = await oldStore.recordAnswer(oc, { caseId: C.id, date: '2026-12-02' }, 'alice', wrong, undefined, 0);
  assert.equal(dup, 'duplicate');
});
