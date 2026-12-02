/** Rate-limiter tests (release brief point 3: lightweight abuse protection).
 *  Mounts the middleware over a dummy route on the in-memory Devvit fake and asserts
 *  GETs are untouched, mutating calls are counted per player, the 91st call in a window
 *  is refused with 429, counts are independent per player, and a Redis failure fails open. */
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { rateLimit } from './ratelimit.ts';
import { reset, setUser } from '../../../tools/fake-devvit.ts';

const app = new Hono();
app.use('/api/*', rateLimit);
app.post('/api/ping', (c) => c.json({ ok: true }));
app.get('/api/ping', (c) => c.json({ ok: true }));

const POST = () => app.request('/api/ping', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
const GET = () => app.request('/api/ping');

beforeEach(() => { reset(); setUser('flood'); });

test('GETs are never limited', async () => {
  for (let i = 0; i < 120; i++) assert.equal((await GET()).status, 200);
});

test('mutating calls past 90 per minute get 429; the limit is per player', async () => {
  for (let i = 0; i < 90; i++) assert.equal((await POST()).status, 200, `call ${i + 1}`);
  const over = await POST();
  assert.equal(over.status, 429);
  assert.match(await over.text(), /Slow down/);
  // A different player is unaffected by the first player's flood.
  setUser('someone-else');
  assert.equal((await POST()).status, 200);
});

test('a broken Redis fails open instead of taking the game down', async () => {
  // The fake's incrBy only fails on a non-numeric stored value; plant one on this player's bucket.
  const { redis } = await import('@devvit/web/server');
  const bucket = Math.floor(Date.now() / 60000);
  await redis.set(`rl:m:flood:${bucket}`, 'not-a-number');
  const r = await POST();
  assert.equal(r.status, 200, 'limiter must fail open');
});
