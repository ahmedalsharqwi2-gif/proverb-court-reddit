import { Hono } from 'hono';
import type { Context } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { MYSTERIES, utcDate } from '../mystery/registry';
import { proceduralCase, proceduralIds } from '../mystery/procedural';
import { ask, deliver, inspect, newSession, NO_FLAGS, toPublic } from '../mystery/engine';
import type { MysteryCase } from '../mystery/engine';
import { applyDelivery, emptyProfile } from '../../shared/progress';
import type { Profile } from '../../shared/progress';
import { hash32, mapOf, migrateWorld, pickNext, seedFor, SPECIALIZATIONS, TIER_RULES, tierFor } from '../../shared/world';
import type { PlayerWorld, SpecId } from '../../shared/world';
import { answerOffer, decide, leaning, letterFor, playerTitle, SIDE } from '../../shared/story';
import type { Choice } from '../../shared/story';
import type { MysteryReveal, MysterySession, VerdictRequest } from '../../shared/mystery-types';

/**
 * PERSONAL ADVENTURE. Separate Redis keys from ranked/daily play: nothing here touches the daily leaderboards,
 * weekly board, XP or streak. Personal results are never ranked against each other (different cases and tiers).
 */
export const personal = new Hono();

const kWorld = (u: string) => `mys:w:${u}`;
const kSess = (u: string, id: string, n: number) => `mys:ps:${u}:${id}:${n}`;
const kRes = (u: string, id: string, n: number) => `mys:pr:${u}:${id}:${n}`;
const kLock = (u: string, id: string, n: number) => `mys:pl:${u}:${id}:${n}`;
const kProf = (u: string) => `mys:p:${u}`;

const parseStored = <T,>(raw: string | undefined | null): T | null => { if (!raw) return null; try { return JSON.parse(raw) as T; } catch { return null; } };
async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}
async function loadWorld(u: string): Promise<PlayerWorld> {
  const raw = await redis.get(kWorld(u));
  if (!raw) return migrateWorld(null);
  try { return migrateWorld(JSON.parse(raw)); } catch { return migrateWorld(null); }
}
const saveWorld = (u: string, w: PlayerWorld) => redis.set(kWorld(u), JSON.stringify(w));
const POOL = (u: string) => [...MYSTERIES.map((m) => m.id), ...proceduralIds(u)];

/** The case as played in personal mode: the tier may change the question budget (never ranked play). */
function tuned(mc: MysteryCase, tier: PlayerWorld['tier']): MysteryCase {
  return { ...mc, questionBudget: Math.max(3, mc.questionBudget + TIER_RULES[tier].budgetDelta) };
}
const caseOf = (id: string) => MYSTERIES.find((m) => m.id === id) ?? proceduralCase(id);

/** Make sure the player has a persisted current case (assigned once, stable across refresh). */
async function ensureCurrent(u: string, w: PlayerWorld, side?: 'favour' | 'audit' | null): Promise<PlayerWorld> {
  if (w.current) return w;
  // The player's path changes where the next case comes from: mercy draws curated cases first, firm draws generated audits first.
  const lean = leaning(w.story); const prefer = lean === 'mercy' ? 'curated' : lean === 'firm' ? 'generated' : null;
  let pool = POOL(u); let id = pickNext(u, w, pool, prefer);
  for (let t = 0; id && !caseOf(id) && t < 8; t++) { pool = pool.filter((x) => x !== id); id = pickNext(u, w, pool, prefer); } // skip a seed its template rejected
  if (!id || !caseOf(id)) return w;
  const tier = w.tierLocked ? w.tier : tierFor(w.history);
  const next: PlayerWorld = { ...w, tier, current: { id, seed: seedFor(u, id, w.history.length), tier, score: null, verdictCorrect: null, at: '', ...(side ? { side } : {}) } };
  await saveWorld(u, next);
  return next;
}

function storyView(w: PlayerWorld) {
  const st = w.story; const cur = w.current; const finished = !!cur && cur.score !== null;
  const lastT = st.last ? caseOf(st.last.caseId)?.title ?? null : null;
  const letter = !finished && w.history.length ? letterFor(st, lastT) : null;
  return {
    lean: leaning(st), mercy: st.mercy, firm: st.firm, title: playerTitle(st), titles: st.titles,
    awaitingDecision: finished && !st.decisions[cur!.id],
    decided: finished ? st.decisions[cur!.id] ?? null : null,
    offer: st.offer ? { kind: st.offer, name: SIDE[st.offer].name, blurb: SIDE[st.offer].blurb } : null,
    side: cur && cur.score === null && cur.side ? { kind: cur.side, name: SIDE[cur.side].name } : null,
    letter,
    relations: Object.entries(st.rel).map(([id, points]) => ({ id, points })),
  };
}

async function state(u: string, w: PlayerWorld) {
  const cur = w.current;
  const mc = cur ? caseOf(cur.id) : undefined;
  const n = cur && cur.score !== null ? w.history.length - 1 : w.history.length; // a finished case keeps the index it was played under
  let session: MysterySession | undefined; let reveal: MysteryReveal | undefined;
  if (cur && mc) {
    const raw = await redis.get(kSess(u, cur.id, n));
    session = parseStored<MysterySession>(raw) ?? newSession(tuned(mc, cur.tier));
    const rr = session.done ? await redis.get(kRes(u, cur.id, n)) : null;
    reveal = parseStored<MysteryReveal>(rr) ?? undefined;
  }
  return {
    status: 'ok' as const,
    world: {
      spec: w.spec, specs: SPECIALIZATIONS, tier: cur?.tier ?? w.tier, tierRule: TIER_RULES[cur?.tier ?? w.tier],
      finished: w.history.length, poolSize: POOL(u).length, exhausted: !cur && w.history.length >= POOL(u).length,
      story: storyView(w),
      map: mapOf(w.history, w.spec).map((d) => ({ ...d, cases: d.cases.map((id) => caseOf(id)?.title ?? id) })),
      history: w.history.map((h) => ({ id: h.id, title: caseOf(h.id)?.title ?? h.id, score: h.score, tier: h.tier })),
    },
    ...(mc && cur ? { mystery: toPublic(tuned(mc, cur.tier), NO_FLAGS, hash32(`personal|${u}|${mc.id}`)), session, ...(reveal ? { reveal } : {}) } : {}),
  };
}

personal.get('/state', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in to Reddit to start your adventure' }, 401);
  return c.json(await state(u, await ensureCurrent(u, await loadWorld(u))));
});

personal.post('/spec', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in' }, 401);
  const b = await c.req.json<{ spec?: string }>().catch(() => ({} as { spec?: string }));
  if (!SPECIALIZATIONS.some((s) => s.id === b.spec)) return c.json({ status: 'error', message: 'unknown specialization' }, 400);
  const w = await loadWorld(u);
  await saveWorld(u, { ...w, spec: b.spec as SpecId });
  return c.json({ status: 'ok', spec: b.spec });
});

async function step(c: Context, kind: 'ask' | 'inspect') {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in' }, 401);
  const w = await ensureCurrent(u, await loadWorld(u));
  const cur = w.current; const mc = cur && caseOf(cur.id);
  if (!cur || !mc) return c.json({ status: 'error', message: 'no active case' }, 404);
  if (cur.score !== null) return c.json({ status: 'error', message: 'case already finished' }, 409);
  const body = await c.req.json<{ id?: string }>().catch(() => ({} as { id?: string }));
  if (typeof body.id !== 'string') return c.json({ status: 'error', message: 'id required' }, 400);
  const tc = tuned(mc, cur.tier); const n = w.history.length;
  const raw = await redis.get(kSess(u, cur.id, n));
  const s = parseStored<MysterySession>(raw) ?? newSession(tc);
  const r = kind === 'ask' ? ask(tc, s, body.id) : inspect(tc, s, body.id);
  if (!r.ok) return c.json({ status: 'error', message: r.message }, 400);
  await redis.set(kSess(u, cur.id, n), JSON.stringify(r.session));
  return c.json({ status: 'ok', session: r.session, entry: r.entry });
}
personal.post('/ask', (c) => step(c, 'ask'));
personal.post('/inspect', (c) => step(c, 'inspect'));

personal.post('/verdict', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in' }, 401);
  const w = await ensureCurrent(u, await loadWorld(u));
  const cur = w.current; const mc = cur && caseOf(cur.id);
  if (!cur || !mc) return c.json({ status: 'error', message: 'no active case' }, 404);
  if (cur.score !== null) return c.json({ status: 'error', message: 'verdict already delivered' }, 409);
  const body = await c.req.json<VerdictRequest>().catch(() => null);
  if (!body || typeof body.verdictId !== 'string' || typeof body.reasonId !== 'string' || !Array.isArray(body.support) || !Array.isArray(body.contradictions))
    return c.json({ status: 'error', message: 'malformed verdict' }, 400);
  const n = w.history.length; const tc = tuned(mc, cur.tier);
  const guard = await redis.set(kLock(u, cur.id, n), '1', { nx: true });
  if (guard === null || guard === undefined) return c.json({ status: 'error', message: 'verdict already delivered' }, 409);
  const raw = await redis.get(kSess(u, cur.id, n));
  const s = parseStored<MysterySession>(raw) ?? newSession(tc);
  const r = deliver(tc, s, body);
  if (!r.ok) { await redis.del(kLock(u, cur.id, n)); return c.json({ status: 'error', message: r.message }, 400); }
  // Passport stamp only: personal play never grants ranked XP, streak or board scores.
  const praw = await redis.get(kProf(u));
  let prof: Profile = emptyProfile();
  if (praw) { try { prof = { ...emptyProfile(), ...(JSON.parse(praw) as Partial<Profile>) }; } catch { /* keep empty */ } }
  const stampId = (mc.stamp ?? { id: mc.id }).id;
  if (r.reveal.verdictCorrect && !prof.stamps.includes(stampId)) prof = { ...prof, stamps: [...prof.stamps, stampId] };
  const done = { id: cur.id, seed: cur.seed, tier: cur.tier, ...(cur.side ? { side: cur.side } : {}), score: r.reveal.breakdown.total, verdictCorrect: r.reveal.verdictCorrect, at: utcDate(Date.now()) };
  const story = cur.side && r.reveal.verdictCorrect && !w.story.titles.includes(SIDE[cur.side].title) ? { ...w.story, titles: [...w.story.titles, SIDE[cur.side].title] } : w.story;
  const nextW: PlayerWorld = { ...w, story, current: null, history: [...w.history, done] };
  await Promise.all([
    redis.set(kSess(u, cur.id, n), JSON.stringify(r.session)), redis.set(kRes(u, cur.id, n), JSON.stringify(r.reveal)),
    redis.set(kProf(u), JSON.stringify(prof)),
    // keep the finished case readable until the player asks for the next one
    redis.set(kWorld(u), JSON.stringify({ ...nextW, current: { ...done } })),
  ]);
  return c.json({ status: 'ok', session: r.session, reveal: r.reveal });
});

/** One decision per finished case: show mercy or stay firm. Stored, and it shapes the next case. */
personal.post('/decide', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in' }, 401);
  const w = await loadWorld(u);
  const b = await c.req.json<{ choice?: string }>().catch(() => ({} as { choice?: string }));
  if (b.choice !== 'mercy' && b.choice !== 'firm') return c.json({ status: 'error', message: 'choice must be mercy or firm' }, 400);
  if (!w.current || w.current.score === null) return c.json({ status: 'error', message: 'finish the case first' }, 409);
  const ns = decide(w.story, w.current.id, b.choice as Choice);
  if (!ns) return c.json({ status: 'error', message: 'already decided' }, 409);
  await saveWorld(u, { ...w, story: ns });
  return c.json(await state(u, { ...w, story: ns }));
});

/** Player asks for their next personal case after finishing one. */
personal.post('/next', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in' }, 401);
  let w = await loadWorld(u);
  if (w.current && w.current.score === null) return c.json(await state(u, w)); // unfinished case stays
  if (w.current && !w.story.decisions[w.current.id]) return c.json({ status: 'error', message: 'make your decision on the last case first' }, 409);
  const b = await c.req.json<{ side?: boolean }>().catch(() => ({} as { side?: boolean }));
  let side: 'favour' | 'audit' | null = null;
  if (w.story.offer) { const a = answerOffer(w.story, b.side === true); w = { ...w, story: a.story }; side = a.kind; }
  const cleared: PlayerWorld = { ...w, current: null };
  return c.json(await state(u, await ensureCurrent(u, cleared, side)));
});

void applyDelivery;
