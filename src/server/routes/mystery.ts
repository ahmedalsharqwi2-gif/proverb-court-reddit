import { Hono } from 'hono';
import type { Context } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { MYSTERIES, mysteryForDay, mysteryIndexForDay, MYSTERY_EPOCH_MS, utcDate } from '../mystery/registry';
import { ask, deliver, inspect, newSession, NO_FLAGS, toPublic } from '../mystery/engine';
import { hash32 } from '../../shared/world';
import type { MysteryCase } from '../mystery/engine';
import { ACHIEVEMENTS, applyDelivery, emptyProfile, rankFor } from '../../shared/progress';
import type { Profile } from '../../shared/progress';
import type {
  AskApi, HubApi, MysteryApi, MysteryReveal, MysterySession, VerdictApi, VerdictRequest,
} from '../../shared/mystery-types';

export const mystery = new Hono();

const kSess = (id: string, u: string) => `mys:s:${id}:${u}`;
const kRes = (id: string, u: string) => `mys:r:${id}:${u}`;
const kLock = (id: string, u: string) => `mys:l:${id}:${u}`;
const kDist = (id: string) => `mys:d:${id}`;
const kLb = (id: string) => `mys:lb:${id}`;
const kProf = (u: string) => `mys:p:${u}`;
const kWeek = (w: string) => `mys:wk:${w}`;
const kWeekN = (w: string) => `mys:wkn:${w}`;

async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}
const stampOf = (c: MysteryCase) => c.stamp ?? { id: c.id, name: c.title };
/** Monday (UTC) of the week containing nowMs, as YYYY-MM-DD. */
export function weekKey(nowMs: number): string {
  const d = new Date(nowMs); const dow = (d.getUTCDay() + 6) % 7;
  return utcDate(nowMs - dow * 86400000);
}
/** A case is playable once its first rotation day has arrived (today's case plus the archive). */
function available(c: MysteryCase, nowMs: number): boolean {
  const idx = MYSTERIES.indexOf(c);
  const days = Math.floor((nowMs - MYSTERY_EPOCH_MS) / 86400000);
  return days >= idx;
}
async function load(c: MysteryCase, u: string): Promise<MysterySession> {
  const raw = await redis.get(kSess(c.id, u));
  if (raw) { try { return JSON.parse(raw) as MysterySession; } catch { /* fall through */ } }
  return newSession(c);
}
async function loadProfile(u: string): Promise<Profile> {
  const raw = await redis.get(kProf(u));
  if (raw) { try { return { ...emptyProfile(), ...(JSON.parse(raw) as Partial<Profile>) }; } catch { /* fall through */ } }
  return emptyProfile();
}
async function community(c: MysteryCase): Promise<NonNullable<MysteryReveal['community']>> {
  const dist = await redis.hGetAll(kDist(c.id));
  const distribution: Record<string, number> = {};
  let total = 0;
  for (const [k, v] of Object.entries(dist)) { distribution[k] = Number(v); total += Number(v); }
  const top = (await redis.zRange(kLb(c.id), 0, 4, { by: 'rank', reverse: true })).map((m) => ({ user: m.member, score: m.score }));
  return { total, distribution, top };
}
const find = (id: string, nowMs: number): MysteryCase | undefined => {
  const c = MYSTERIES.find((x) => x.id === id);
  return c && available(c, nowMs) ? c : undefined;
};
async function doneScore(c: MysteryCase, u: string): Promise<number | null> {
  const raw = await redis.get(kRes(c.id, u));
  if (!raw) return null;
  try { return (JSON.parse(raw) as MysteryReveal).breakdown.total; } catch { return null; }
}

mystery.get('/hub', async (c) => {
  const now = Date.now(); const u = await user();
  const today = mysteryForDay(now);
  const prof = await loadProfile(u);
  const r = rankFor(prof.xp);
  const wk = weekKey(now);
  const top = (await redis.zRange(kWeek(wk), 0, 4, { by: 'rank', reverse: true })).map((m) => ({ user: m.member, score: m.score }));
  const total = Number((await redis.get(kWeekN(wk))) ?? 0);
  const avail = MYSTERIES.filter((x) => available(x, now));
  const rows = await Promise.all(avail.map(async (x) => { const s = await doneScore(x, u); return { id: x.id, title: x.title, done: s !== null, score: s }; }));
  return c.json<HubApi>({
    status: 'ok', date: utcDate(now), username: u,
    today: rows.find((x) => x.id === today.id) ?? { id: today.id, title: today.title, done: false, score: null },
    archive: rows.filter((x) => x.id !== today.id),
    profile: { xp: prof.xp, played: prof.played, solved: prof.solved, perfect: prof.perfect, streak: prof.streak, bestStreak: prof.bestStreak, bestScore: prof.bestScore },
    rank: { name: r.rank.name, next: r.next?.name ?? null, into: r.into, span: r.span },
    stamps: MYSTERIES.map((x) => ({ id: stampOf(x).id, name: stampOf(x).name, earned: prof.stamps.includes(stampOf(x).id) })),
    achievements: ACHIEVEMENTS.map((a) => ({ ...a, earned: prof.achievements.includes(a.id) })),
    weekly: { total, top },
  });
});

mystery.get('/:id', async (c) => {
  const now = Date.now();
  const mc = find(c.req.param('id'), now);
  if (!mc) return c.json<MysteryApi>({ status: 'error', message: 'unknown or not yet available mystery' }, 404);
  const u = await user();
  const session = await load(mc, u);
  const stored = session.done ? await redis.get(kRes(mc.id, u)) : null;
  let reveal: MysteryReveal | undefined;
  if (stored) { try { reveal = JSON.parse(stored) as MysteryReveal; } catch { reveal = undefined; } }
  if (reveal) reveal.community = await community(mc);
  return c.json<MysteryApi>({ status: 'ok', mystery: toPublic(mc, NO_FLAGS, hash32(`daily|${mc.id}`)), session, ...(reveal ? { reveal } : {}) });
});

async function step(c: Context, kind: 'ask' | 'inspect') {
  const mc = find(c.req.param('id') ?? '', Date.now());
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
  const now = Date.now();
  const mc = find(c.req.param('id'), now);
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
  const prof = await loadProfile(u);
  const b = r.reveal.breakdown;
  const applied = applyDelivery(prof, {
    total: b.total, verdictCorrect: r.reveal.verdictCorrect, contradictionsFound: b.contradictionsFound,
    contradictionsTotal: b.contradictionsTotal, questionsUsed: s.asked.length, stamp: stampOf(mc).id,
  }, utcDate(now));
  const rk = rankFor(applied.profile.xp);
  r.reveal.progress = {
    xp: applied.profile.xp, rank: rk.rank.name, nextRank: rk.next?.name ?? null, into: rk.into, span: rk.span,
    newStamp: applied.newStamp, newAchievements: applied.newAchievements, streak: applied.profile.streak,
  };
  const wk = weekKey(now);
  await Promise.all([
    redis.set(kSess(mc.id, u), JSON.stringify(r.session)),
    redis.set(kRes(mc.id, u), JSON.stringify(r.reveal)),
    redis.set(kProf(u), JSON.stringify(applied.profile)),
    redis.hIncrBy(kDist(mc.id), body.verdictId, 1),
    redis.zAdd(kLb(mc.id), { member: u, score: b.total }),
    redis.zIncrBy(kWeek(wk), u, b.total),
    redis.incrBy(kWeekN(wk), 1),
  ]);
  r.reveal.community = await community(mc);
  return c.json<VerdictApi>({ status: 'ok', session: r.session, reveal: r.reveal });
});

export const _test = { mysteryIndexForDay };
