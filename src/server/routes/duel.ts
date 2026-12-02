import { Hono } from 'hono';
import type { Context } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { randomBytes } from 'node:crypto';
import { MYSTERIES } from '../mystery/registry';
import { caseById } from '../mystery/procedural';
import { ask, deliver, inspect, newSession, NO_FLAGS, toPublic } from '../mystery/engine';
import { hash32 } from '../../shared/world';
import type { MysteryReveal, MysterySession, VerdictRequest } from '../../shared/mystery-types';
import {
  codeFromBytes, joinDuel, kDone, kLock, kMeta, kMine, kRes, kSess, newDuel, opponentOf, outcomeFor, parseInvite, roleOf,
} from '../../shared/duel';
import type { DuelInfo, DuelMeta, DuelResult } from '../../shared/duel';

/**
 * ASYNC DUEL. Two real players get the identical case and question budget; the server scores each verdict and
 * the higher score wins. Keys are all under duel:<id>:, so nothing here touches ranked, daily, weekly or personal data.
 * Hand-written cases only (same pool for both players). Answers and solutions never leave the server before a verdict.
 */
export const duel = new Hono();

async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}
const err = (c: Context, code: 400 | 401 | 403 | 404 | 409 | 500, message: string) => c.json({ status: 'error' as const, message }, code);
const parse = <T,>(raw: string | undefined | null): T | null => { if (!raw) return null; try { return JSON.parse(raw) as T; } catch { return null; } };

async function loadMeta(id: string): Promise<DuelMeta | null> { return parse<DuelMeta>(await redis.get(kMeta(id))); }
async function remember(u: string, id: string): Promise<void> {
  const list = parse<string[]>(await redis.get(kMine(u))) ?? [];
  if (list.includes(id)) return;
  await redis.set(kMine(u), JSON.stringify([id, ...list].slice(0, 30)));
}
const duelIdOf = (c: Context): string | null => parseInvite(c.req.query('d') ?? '');

/** Resolve the duel for the caller; the caller must be one of its two players. */
async function mine(c: Context): Promise<{ u: string; meta: DuelMeta } | Response> {
  const u = await user();
  if (u === 'anonymous') return err(c, 401, 'log in to Reddit to duel');
  const id = duelIdOf(c);
  if (!id) return err(c, 400, 'duel code required');
  const meta = await loadMeta(id);
  if (!meta) return err(c, 404, 'no such duel');
  if (!roleOf(meta, u)) return err(c, 403, 'you are not a player in this duel');
  return { u, meta };
}

async function sessionOf(meta: DuelMeta, u: string, mc: NonNullable<ReturnType<typeof caseById>>): Promise<MysterySession> {
  return parse<MysterySession>(await redis.get(kSess(meta.id, u))) ?? newSession({ ...mc, questionBudget: meta.budget });
}

async function info(meta: DuelMeta, u: string): Promise<DuelInfo> {
  const opp = opponentOf(meta, u);
  const mineR = parse<DuelResult>(await redis.get(kDone(meta.id, u)));
  const theirR = opp ? parse<DuelResult>(await redis.get(kDone(meta.id, opp))) : null;
  return { id: meta.id, role: roleOf(meta, u)!, opponent: opp, opponentDone: !!theirR, budget: meta.budget, outcome: outcomeFor(mineR, theirR) };
}

/** Both players get the same hand-written case. The budget is stored once so it can never differ between them. */
duel.post('/create', async (c) => {
  const u = await user();
  if (u === 'anonymous') return err(c, 401, 'log in to Reddit to duel');
  const ids = MYSTERIES.map((m) => m.id);
  for (let i = 0; i < 5; i++) {
    const id = codeFromBytes(randomBytes(8));
    const meta = newDuel(id, ids, (cid) => caseById(cid)?.questionBudget, u, Date.now());
    if (!meta) return err(c, 500, 'no case available');
    const ok = await redis.set(kMeta(id), JSON.stringify(meta), { nx: true });
    if (ok === null || ok === undefined) continue; // code collision: draw another
    await remember(u, id);
    return c.json({ status: 'ok', code: id, invite: `duel:${id}`, duel: await info(meta, u) });
  }
  return err(c, 500, 'could not create a duel, try again');
});

duel.post('/join', async (c) => {
  const u = await user();
  if (u === 'anonymous') return err(c, 401, 'log in to Reddit to duel');
  const b = await c.req.json<{ code?: string }>().catch(() => ({} as { code?: string }));
  const id = parseInvite(typeof b.code === 'string' ? b.code : '');
  if (!id) return err(c, 400, 'that does not look like a duel code');
  const meta = await loadMeta(id);
  if (!meta) return err(c, 404, 'no such duel');
  const r = joinDuel(meta, u);
  if (!r.ok) return err(c, r.code, r.message);
  if (r.changed) {
    // re-read to close the race where two players join at once: the first write wins
    const again = await loadMeta(id);
    if (again && again.joiner && again.joiner !== u) return err(c, 409, 'this duel already has two players');
    await redis.set(kMeta(id), JSON.stringify(r.meta));
    const check = await loadMeta(id);
    if (check?.joiner !== u) return err(c, 409, 'this duel already has two players');
  }
  await remember(u, id);
  return c.json({ status: 'ok', code: id, duel: await info(r.meta, u) });
});

duel.get('/mine', async (c) => {
  const u = await user();
  if (u === 'anonymous') return err(c, 401, 'log in to Reddit to duel');
  const ids = parse<string[]>(await redis.get(kMine(u))) ?? [];
  const out: Array<{ code: string; title: string; role: string; opponent: string | null; done: boolean; outcome: 'me' | 'them' | 'draw' | null }> = [];
  for (const id of ids) {
    const meta = await loadMeta(id);
    if (!meta || !roleOf(meta, u)) continue;
    const i = await info(meta, u);
    const mineR = await redis.get(kDone(id, u));
    out.push({ code: id, title: caseById(meta.caseId)?.title ?? 'Case', role: i.role, opponent: i.opponent, done: !!mineR, outcome: i.outcome?.winner ?? null });
  }
  return c.json({ status: 'ok', duels: out });
});

/** Same shape as /api/personal/state (mystery + session + reveal) plus a `duel` block. */
duel.get('/state', async (c) => {
  const r = await mine(c); if (r instanceof Response) return r;
  const { u, meta } = r; const mc = caseById(meta.caseId);
  if (!mc) return err(c, 404, 'case unavailable');
  const session = await sessionOf(meta, u, mc);
  const reveal = session.done ? parse<MysteryReveal>(await redis.get(kRes(meta.id, u))) : null;
  return c.json({ status: 'ok', mystery: toPublic({ ...mc, questionBudget: meta.budget }, NO_FLAGS, hash32(`duel|${meta.id}`)), session, ...(reveal ? { reveal } : {}), duel: await info(meta, u) });
});

async function step(c: Context, kind: 'ask' | 'inspect') {
  const r = await mine(c); if (r instanceof Response) return r;
  const { u, meta } = r; const mc = caseById(meta.caseId);
  if (!mc) return err(c, 404, 'case unavailable');
  const body = await c.req.json<{ id?: string }>().catch(() => ({} as { id?: string }));
  if (typeof body.id !== 'string') return err(c, 400, 'id required');
  const tc = { ...mc, questionBudget: meta.budget };
  const s = await sessionOf(meta, u, mc);
  const res = kind === 'ask' ? ask(tc, s, body.id) : inspect(tc, s, body.id);
  if (!res.ok) return err(c, 400, res.message);
  await redis.set(kSess(meta.id, u), JSON.stringify(res.session));
  return c.json({ status: 'ok', session: res.session, entry: res.entry });
}
duel.post('/ask', (c) => step(c, 'ask'));
duel.post('/inspect', (c) => step(c, 'inspect'));

duel.post('/verdict', async (c) => {
  const r = await mine(c); if (r instanceof Response) return r;
  const { u, meta } = r; const mc = caseById(meta.caseId);
  if (!mc) return err(c, 404, 'case unavailable');
  const body = await c.req.json<VerdictRequest>().catch(() => null);
  if (!body || typeof body.verdictId !== 'string' || typeof body.reasonId !== 'string' || !Array.isArray(body.support) || !Array.isArray(body.contradictions))
    return err(c, 400, 'malformed verdict');
  const guard = await redis.set(kLock(meta.id, u), '1', { nx: true });
  if (guard === null || guard === undefined) return err(c, 409, 'verdict already delivered');
  const tc = { ...mc, questionBudget: meta.budget };
  const res = deliver(tc, await sessionOf(meta, u, mc), body);
  if (!res.ok) { await redis.del(kLock(meta.id, u)); return err(c, 400, res.message); }
  const result: DuelResult = { score: res.reveal.breakdown.total, verdictCorrect: res.reveal.verdictCorrect, questionsLeft: res.session.questionsLeft };
  await Promise.all([
    redis.set(kSess(meta.id, u), JSON.stringify(res.session)),
    redis.set(kRes(meta.id, u), JSON.stringify(res.reveal)),
    redis.set(kDone(meta.id, u), JSON.stringify(result)),
  ]);
  return c.json({ status: 'ok', session: res.session, reveal: res.reveal, duel: await info(meta, u) });
});
