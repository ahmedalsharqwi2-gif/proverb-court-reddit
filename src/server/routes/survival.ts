import { Hono } from 'hono';
import type { Context } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { MYSTERIES } from '../mystery/registry';
import { caseById, proceduralIds } from '../mystery/procedural';
import { ask, deliver, inspect, newSession, NO_FLAGS, toPublic } from '../mystery/engine';
import { hash32 } from '../../shared/world';
import { advance, BOARD_SIZE, migrateSurvival, rankBoard, recordVerdict, SURVIVAL_LIVES } from '../../shared/survival';
import type { SurvivalState } from '../../shared/survival';
import type { MysteryReveal, MysterySession, VerdictRequest } from '../../shared/mystery-types';

/**
 * SURVIVAL MODE. One life: a run is consecutive correct verdicts until the first wrong one.
 * Redis: every per-player key starts with `survival:<user>:`. The best-run board is the only shared key
 * (`survival:board`, a sorted set of best streaks). Nothing here reads or writes ranked, daily, weekly or personal keys.
 * Answers stay server-side: the client only receives the public case, the session, and the reveal after the verdict.
 */
const survival = new Hono();
export default survival;

const kState = (u: string) => `survival:${u}:state`;
const kSess = (u: string, run: number, n: number) => `survival:${u}:s:${run}:${n}`;
const kRes = (u: string, run: number, n: number) => `survival:${u}:r:${run}:${n}`;
const kLock = (u: string, run: number, n: number) => `survival:${u}:l:${run}:${n}`;
const K_BOARD = 'survival:board';

const parseStored = <T,>(raw: string | undefined | null): T | null => { if (!raw) return null; try { return JSON.parse(raw) as T; } catch { return null; } };
async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}
async function load(u: string): Promise<SurvivalState> {
  const raw = await redis.get(kState(u));
  if (!raw) return migrateSurvival(null);
  try { return migrateSurvival(JSON.parse(raw)); } catch { return migrateSurvival(null); }
}
const save = (u: string, s: SurvivalState) => redis.set(kState(u), JSON.stringify(s));
const pool = (u: string) => [...MYSTERIES.map((m) => m.id), ...proceduralIds(u)];

function advanceValid(u: string, s: SurvivalState): SurvivalState {
  let p = pool(u); let n = advance(u, s, p);
  for (let t = 0; t < 8 && n.cur && !caseById(n.cur.id); t++) { const bad = n.cur.id; p = p.filter((x) => x !== bad); n = advance(u, s, p); } // skip a seed its template rejected
  return n;
}

async function ensure(u: string, s: SurvivalState): Promise<SurvivalState> {
  if (s.cur || s.over) return s;
  const n = advanceValid(u, s);
  await save(u, n);
  return n;
}

async function board(mine: number) {
  let rows: Array<{ user: string; best: number }> = [];
  try {
    const z = await redis.zRange(K_BOARD, 0, BOARD_SIZE - 1, { by: 'rank', reverse: true });
    rows = z.map((e) => ({ user: e.member, best: e.score }));
  } catch { rows = []; }
  return { top: rankBoard(rows), mine };
}

async function view(u: string, s: SurvivalState) {
  const cur = s.cur; const mc = cur ? caseById(cur.id) : undefined;
  const step = s.played.length - 1;
  let session: MysterySession | undefined; let reveal: MysteryReveal | undefined;
  if (cur && mc) {
    const raw = await redis.get(kSess(u, s.runNo, step));
    session = parseStored<MysterySession>(raw) ?? newSession(mc);
    const rr = session.done ? await redis.get(kRes(u, s.runNo, step)) : null;
    reveal = parseStored<MysteryReveal>(rr) ?? undefined;
  }
  return {
    status: 'ok' as const,
    survival: {
      rule: 'One life. Win as many correct verdicts in a row as you can; the first wrong verdict ends the run.',
      lives: s.lives, maxLives: SURVIVAL_LIVES, streak: s.streak, best: s.best, runs: s.runs, lastRun: s.lastRun,
      over: s.over, cleared: s.cleared, caseNo: s.played.length,
      board: await board(s.best),
    },
    ...(mc && cur ? { mystery: toPublic(mc, NO_FLAGS, hash32(`survival|${u}|${mc.id}`)), session, ...(reveal ? { reveal } : {}) } : {}),
  };
}

const needLogin = (c: Context) => c.json({ status: 'error', message: 'log in to Reddit to play survival' }, 401);

survival.get('/state', async (c) => {
  const u = await user(); if (u === 'anonymous') return needLogin(c);
  return c.json(await view(u, await ensure(u, await load(u))));
});

async function step(c: Context, kind: 'ask' | 'inspect') {
  const u = await user(); if (u === 'anonymous') return needLogin(c);
  const s = await ensure(u, await load(u)); const mc = s.cur && caseById(s.cur.id);
  if (!s.cur || !mc || s.over) return c.json({ status: 'error', message: 'no active case' }, 404);
  const body = await c.req.json<{ id?: string }>().catch(() => ({} as { id?: string }));
  if (typeof body.id !== 'string') return c.json({ status: 'error', message: 'id required' }, 400);
  const n = s.played.length - 1;
  const raw = await redis.get(kSess(u, s.runNo, n));
  const sess = parseStored<MysterySession>(raw) ?? newSession(mc);
  const r = kind === 'ask' ? ask(mc, sess, body.id) : inspect(mc, sess, body.id);
  if (!r.ok) return c.json({ status: 'error', message: r.message }, 400);
  await redis.set(kSess(u, s.runNo, n), JSON.stringify(r.session));
  return c.json({ status: 'ok', session: r.session, entry: r.entry });
}
survival.post('/ask', (c) => step(c, 'ask'));
survival.post('/inspect', (c) => step(c, 'inspect'));

survival.post('/verdict', async (c) => {
  const u = await user(); if (u === 'anonymous') return needLogin(c);
  const s = await ensure(u, await load(u)); const mc = s.cur && caseById(s.cur.id);
  if (!s.cur || !mc || s.over) return c.json({ status: 'error', message: 'no active case' }, 404);
  const body = await c.req.json<VerdictRequest>().catch(() => null);
  if (!body || typeof body.verdictId !== 'string' || typeof body.reasonId !== 'string' || !Array.isArray(body.support) || !Array.isArray(body.contradictions))
    return c.json({ status: 'error', message: 'malformed verdict' }, 400);
  const n = s.played.length - 1;
  const guard = await redis.set(kLock(u, s.runNo, n), '1', { nx: true });
  if (guard === null || guard === undefined) return c.json({ status: 'error', message: 'verdict already delivered' }, 409);
  const raw = await redis.get(kSess(u, s.runNo, n));
  const sess = parseStored<MysterySession>(raw) ?? newSession(mc);
  const r = deliver(mc, sess, body);
  if (!r.ok) { await redis.del(kLock(u, s.runNo, n)); return c.json({ status: 'error', message: r.message }, 400); }
  const next = recordVerdict(s, r.reveal.verdictCorrect);
  await Promise.all([
    redis.set(kSess(u, s.runNo, n), JSON.stringify(r.session)),
    redis.set(kRes(u, s.runNo, n), JSON.stringify(r.reveal)),
    save(u, next),
    next.best > s.best ? redis.zAdd(K_BOARD, { member: u, score: next.best }) : Promise.resolve(0),
  ]);
  return c.json({ status: 'ok', session: r.session, reveal: r.reveal, survival: { streak: next.streak, best: next.best, over: next.over, lives: next.lives } });
});

/** After a finished case: continue the run, or after a wrong verdict start a fresh run. An unfinished case stays. */
survival.post('/next', async (c) => {
  const u = await user(); if (u === 'anonymous') return needLogin(c);
  const s = await load(u);
  if (s.cur && !s.cur.done) return c.json(await view(u, s));
  const n = advanceValid(u, s);
  await save(u, n);
  return c.json(await view(u, n));
});
