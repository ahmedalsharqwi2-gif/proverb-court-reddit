import { Hono } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { MERCHANT_CHEST } from '../mystery/merchant-chest';
import { ask, deliver, inspect, newSession, toPublic, validateCase } from '../mystery/engine';
import type { MysteryCase } from '../mystery/engine';
import type { AskApi, MysteryApi, MysteryReveal, MysterySession, VerdictApi, VerdictRequest } from '../../shared/mystery-types';

export const mystery = new Hono();
const CASES: MysteryCase[] = [MERCHANT_CHEST];
for (const c of CASES) {
  const problems = validateCase(c);
  if (problems.length) throw new Error(`mystery ${c.id} invalid: ${problems.join('; ')}`);
}

const kSess = (id: string, u: string) => `mys:s:${id}:${u}`;
const kRes = (id: string, u: string) => `mys:r:${id}:${u}`;
const kLock = (id: string, u: string) => `mys:l:${id}:${u}`;
const kDist = (id: string) => `mys:d:${id}`;
const kLb = (id: string) => `mys:lb:${id}`;

async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}
async function load(c: MysteryCase, u: string): Promise<MysterySession> {
  const raw = await redis.get(kSess(c.id, u));
  if (raw) { try { return JSON.parse(raw) as MysterySession; } catch { /* fall through */ } }
  return newSession(c);
}
async function community(c: MysteryCase): Promise<NonNullable<MysteryReveal['community']>> {
  const dist = await redis.hGetAll(kDist(c.id));
  const distribution: Record<string, number> = {};
  let total = 0;
  for (const [k, v] of Object.entries(dist)) { distribution[k] = Number(v); total += Number(v); }
  const top = (await redis.zRange(kLb(c.id), 0, 4, { by: 'rank', reverse: true })).map((m) => ({ user: m.member, score: m.score }));
  return { total, distribution, top };
}
function find(id: string): MysteryCase | undefined { return CASES.find((c) => c.id === id); }

mystery.get('/:id', async (c) => {
  const mc = find(c.req.param('id'));
  if (!mc) return c.json<MysteryApi>({ status: 'error', message: 'unknown mystery' }, 404);
  const u = await user();
  const session = await load(mc, u);
  const stored = session.done ? await redis.get(kRes(mc.id, u)) : null;
  const reveal = stored ? (JSON.parse(stored) as MysteryReveal) : undefined;
  if (reveal) reveal.community = await community(mc);
  return c.json<MysteryApi>({ status: 'ok', mystery: toPublic(mc), session, ...(reveal ? { reveal } : {}) });
});

async function step(c: import('hono').Context, kind: 'ask' | 'inspect') {
  const mc = find(c.req.param('id') ?? '');
  if (!mc) return c.json<AskApi>({ status: 'error', message: 'unknown mystery' }, 404);
  const u = await user();
  if (u === 'anonymous') return c.json<AskApi>({ status: 'error', message: 'log in to Reddit to investigate' }, 401);
  const body = await c.req.json<{ id?: string }>().catch(() => ({} as { id?: string }));
  if (typeof body.id !== 'string') return c.json<AskApi>({ status: 'error', message: 'id required' }, 400);
  const s = await load(mc, u);
  const r = kind === 'ask' ? ask(mc, s, body.id) : inspect(mc, s, body.id);
  if (!r.ok) return c.json<AskApi>({ status: 'error', message: r.message }, 400);
  await redis.set(kSess(mc.id, u), JSON.stringify(r.session));
  return c.json<AskApi>({ status: 'ok', session: r.session, entry: r.entry });
}
mystery.post('/:id/ask', (c) => step(c, 'ask'));
mystery.post('/:id/inspect', (c) => step(c, 'inspect'));

mystery.post('/:id/verdict', async (c) => {
  const mc = find(c.req.param('id'));
  if (!mc) return c.json<VerdictApi>({ status: 'error', message: 'unknown mystery' }, 404);
  const u = await user();
  if (u === 'anonymous') return c.json<VerdictApi>({ status: 'error', message: 'log in to Reddit to deliver a verdict' }, 401);
  const body = await c.req.json<VerdictRequest>().catch(() => null);
  if (!body || typeof body.verdictId !== 'string' || typeof body.reasonId !== 'string' || !Array.isArray(body.support) || !Array.isArray(body.contradictions))
    return c.json<VerdictApi>({ status: 'error', message: 'malformed verdict' }, 400);
  const guard = await redis.set(kLock(mc.id, u), '1', { nx: true });
  if (guard === null || guard === undefined) return c.json<VerdictApi>({ status: 'error', message: 'verdict already delivered' }, 409);
  const s = await load(mc, u);
  const r = deliver(mc, s, body);
  if (!r.ok) { await redis.del(kLock(mc.id, u)); return c.json<VerdictApi>({ status: 'error', message: r.message }, 400); }
  await Promise.all([
    redis.set(kSess(mc.id, u), JSON.stringify(r.session)),
    redis.set(kRes(mc.id, u), JSON.stringify(r.reveal)),
    redis.hIncrBy(kDist(mc.id), body.verdictId, 1),
    redis.zAdd(kLb(mc.id), { member: u, score: r.reveal.breakdown.total }),
  ]);
  r.reveal.community = await community(mc);
  return c.json<VerdictApi>({ status: 'ok', session: r.session, reveal: r.reveal });
});
