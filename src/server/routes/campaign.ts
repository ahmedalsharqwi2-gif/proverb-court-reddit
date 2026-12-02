/** Season One campaign routes ("The Secrets of the Old City"). Server-authoritative over the
 *  campaign engine: progress, sessions and reveals live in Redis under the Reddit username, and
 *  the client never sends flags, seals or choices. Campaign cases never enter the ranked, daily
 *  or personal pools; these endpoints are the only way to play them. */
import { Hono } from 'hono';
import type { Context } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import {
  ask, deliver, inspect, newSession, solveCipher, solveFragmentPuzzle, solvePuzzle, toPublic,
} from '../mystery/engine';
import {
  CAMPAIGN, CAMPAIGN_CASES, applyChoice, campaignView, flagSet, maybeOpenPalace, masteryFor,
  migrateCampaign, openNote, recordSeal, recordSolved,
} from '../mystery/campaign';
import type { CampaignProgress } from '../mystery/campaign';
import { bookViewFor } from '../mystery/book';
import { FINALE_CASE_ID, evaluateHootAchievements } from '../mystery/hoot/achievements';
import { loadHootState, saveHootState } from '../mystery/hoot/store';
import { setHootAvailability } from './hoot';
import { publicSpec as boardPublic } from '../mystery/puzzles-v3/index';
import { emptyBoard, validateBoard } from '../../shared/deduction';
import { boardHint, effectiveTier, hintDecision } from '../../shared/deduction-scoring';
import { hash32 } from '../../shared/world';
import type { HootContent } from '../../shared/hoot-types';
import type {
  AskApi, MysteryApi, MysteryReveal, MysterySession, VerdictApi, VerdictRequest,
} from '../../shared/mystery-types';
import hootJson from '../mystery/hoot/content.json' with { type: 'json' };

export const campaign = new Hono();

const HOOT = hootJson as unknown as HootContent;

const kProg = (u: string) => `camp:p:${u}`;
const kSess = (id: string, u: string) => `camp:s:${id}:${u}`;
const kBoard = (id: string, u: string) => `camp:b:${id}:${u}`;
const kRes = (id: string, u: string) => `camp:r:${id}:${u}`;
const kLock = (id: string, u: string) => `camp:l:${id}:${u}`;

async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}

async function loadProgress(u: string): Promise<CampaignProgress> {
  const raw = await redis.get(kProg(u));
  if (raw) { try { return migrateCampaign(JSON.parse(raw)); } catch { /* fall through */ } }
  return migrateCampaign(null);
}
const saveProgress = (u: string, p: CampaignProgress) => redis.set(kProg(u), JSON.stringify(p));

async function loadSession(id: string, u: string, mc: (typeof CAMPAIGN_CASES)[string]): Promise<MysterySession> {
  const raw = await redis.get(kSess(id, u));
  let s: MysterySession | null = null;
  if (raw) { try { s = JSON.parse(raw) as MysterySession; } catch { s = null; } }
  s ??= newSession(mc);
  // The finale board only shows records from evidence the player inspected in the earlier cases.
  const bp = boardPublic('board') as { cards?: Array<{ caseId: string }> } | null;
  if (bp?.cards && bp.cards.some((c) => c.caseId === mc.id)) {
    const others = [...new Set(bp.cards.map((c) => c.caseId))].filter((cid) => cid !== mc.id);
    const seen: string[] = [];
    for (const cid of others) {
      const r = await redis.get(kSess(cid, u));
      if (!r) continue;
      try { for (const e of (JSON.parse(r) as MysterySession).inspected ?? []) seen.push(`${cid}:${e}`); } catch { /* skip */ }
    }
    s = { ...s, seen };
  }
  return s;
}

/** Gate re-evaluation is cheap and idempotent; run it on read so older saved progress converges. */
async function currentProgress(u: string): Promise<CampaignProgress> {
  const p = maybeOpenPalace(await loadProgress(u));
  return p;
}

type StepState = 'done' | 'available' | 'locked' | 'unknown';
function stepState(p: CampaignProgress, caseId: string): StepState {
  if (!CAMPAIGN_CASES[caseId]) return 'unknown';
  const s = campaignView(p).steps.find((x) => x.caseId === caseId);
  return s ? s.state : 'unknown';
}

const allSeals = (p: CampaignProgress): boolean => CAMPAIGN.order.every((s) => p.flags[s.seal]);
const finaleSolved = (p: CampaignProgress): boolean =>
  Boolean(p.solved[CAMPAIGN.order[CAMPAIGN.order.length - 1]!.caseId]?.correct);

/** Fill the Hoot builders' availability hook: the confession opens once the finale is solved,
 *  E5 once every Seal Mark (seal_8 included) is found and a hoot_path choice is made. */
setHootAvailability(async (u: string) => {
  const p = await currentProgress(u);
  const hoot = await loadHootState(u);
  const confessionAvailable = finaleSolved(p);
  return { confessionAvailable, endingE5Available: confessionAvailable && allSeals(p) && hoot.choice !== null };
});

/** Client-safe wisdom notes: only for solved cases, only the note's display text (never evidence). */
function notesView(p: CampaignProgress) {
  return CAMPAIGN.order
    .filter((s) => p.solved[s.caseId]?.correct && CAMPAIGN_CASES[s.caseId]?.wisdomNote)
    .map((s) => {
      const n = CAMPAIGN_CASES[s.caseId]!.wisdomNote!;
      return { caseId: s.caseId, page: s.page.number, theme: n.theme, text: n.text, opened: p.notesOpened.includes(s.caseId) };
    });
}

/** Choice specs are revealed only while the choice is actually pending (no story spoilers early). */
function pendingChoicesView(p: CampaignProgress) {
  return campaignView(p).steps
    .filter((s) => s.choicePending)
    .map((s) => {
      const spec = CAMPAIGN.choices.find((x) => x.id === s.choicePending)!;
      const prompt = CAMPAIGN_CASES[s.caseId]?.campaign?.choice?.prompt ?? '';
      return { id: spec.id, after: spec.after, caseId: s.caseId, prompt, options: spec.options.map((o) => ({ setsFlag: o.setsFlag, label: o.label })) };
    });
}

campaign.get('/state', async (c) => {
  const u = await user();
  const p = await currentProgress(u);
  return c.json({
    status: 'ok',
    id: CAMPAIGN.id,
    title: CAMPAIGN.title,
    view: campaignView(p),
    book: bookViewFor(p),
    mastery: masteryFor(p),
    pendingChoices: pendingChoicesView(p),
    notes: notesView(p),
    allSeals: allSeals(p),
  });
});

campaign.get('/case/:id', async (c) => {
  const id = c.req.param('id');
  const mc = CAMPAIGN_CASES[id];
  if (!mc) return c.json<MysteryApi>({ status: 'error', message: 'unknown campaign case' }, 404);
  const u = await user();
  const p = await currentProgress(u);
  if (stepState(p, id) === 'locked') return c.json<MysteryApi>({ status: 'error', message: 'this case is still locked. Follow the story through the Old City first.' }, 403);
  const replay = c.req.query('replay') === '1';
  let session = await loadSession(id, u, mc);
  if (replay && session.done) {
    session = newSession(mc);
    await redis.set(kSess(id, u), JSON.stringify(session));
    await redis.del(kBoard(id, u));
  }
  let reveal: MysteryReveal | undefined;
  if (session.done) {
    const stored = await redis.get(kRes(id, u));
    if (stored) { try { reveal = JSON.parse(stored) as MysteryReveal; } catch { reveal = undefined; } }
  }
  return c.json<MysteryApi>({
    status: 'ok',
    mystery: toPublic(mc, flagSet(p), hash32(`campaign|${mc.id}`), session),
    session,
    ...(reveal ? { reveal } : {}),
  });
});

type Guard = { mc: (typeof CAMPAIGN_CASES)[string]; u: string; p: CampaignProgress } | { error: string; code: 401 | 403 | 404 };
async function guard(id: string, needLogin: boolean): Promise<Guard> {
  const mc = CAMPAIGN_CASES[id];
  if (!mc) return { error: 'unknown campaign case', code: 404 };
  const u = await user();
  if (needLogin && u === 'anonymous') return { error: 'log in to Reddit to play the campaign', code: 401 };
  const p = await currentProgress(u);
  if (stepState(p, id) === 'locked') return { error: 'this case is still locked', code: 403 };
  return { mc, u, p };
}

async function step(c: Context, kind: 'ask' | 'inspect') {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json<AskApi>({ status: 'error', message: g.error }, g.code);
  const body = await c.req.json<{ id?: string }>().catch(() => ({} as { id?: string }));
  if (typeof body.id !== 'string') return c.json<AskApi>({ status: 'error', message: 'id required' }, 400);
  const s = await loadSession(id, g.u, g.mc);
  const flags = flagSet(g.p);
  const r = kind === 'ask' ? ask(g.mc, s, body.id, flags) : inspect(g.mc, s, body.id, flags);
  if (!r.ok) return c.json<AskApi>({ status: 'error', message: r.message }, 400);
  const writes: Array<Promise<unknown>> = [redis.set(kSess(id, g.u), JSON.stringify(r.session))];
  if (kind === 'inspect') {
    // Inspecting an optional Seal Mark card records it (and may open the palace, replays included).
    const p2 = recordSeal(g.p, id, body.id);
    if (p2 && p2 !== g.p) writes.push(saveProgress(g.u, p2));
  }
  await Promise.all(writes);
  return c.json<AskApi>({ status: 'ok', session: r.session, entry: r.entry });
}
campaign.post('/case/:id/ask', (c) => step(c, 'ask'));
campaign.post('/case/:id/inspect', (c) => step(c, 'inspect'));

campaign.post('/case/:id/verdict', async (c) => {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json<VerdictApi>({ status: 'error', message: g.error }, g.code);
  const body = await c.req.json<VerdictRequest>().catch(() => null);
  if (!body || typeof body.verdictId !== 'string' || typeof body.reasonId !== 'string' || !Array.isArray(body.support) || !Array.isArray(body.contradictions))
    return c.json<VerdictApi>({ status: 'error', message: 'malformed verdict' }, 400);
  const lock = await redis.set(kLock(id, g.u), '1', { nx: true });
  if (lock === null || lock === undefined) return c.json<VerdictApi>({ status: 'error', message: 'verdict is being delivered' }, 409);
  const s = await loadSession(id, g.u, g.mc);
  const r = deliver(g.mc, s, body);
  if (!r.ok) { await redis.del(kLock(id, g.u)); return c.json<VerdictApi>({ status: 'error', message: r.message }, 400); }
  let p = g.p;
  const alreadySolved = Boolean(p.solved[id]);
  // A stored reveal from an earlier run means this finale attempt is not the player's first.
  const priorReveal = id === FINALE_CASE_ID ? await redis.get(kRes(id, g.u)) : null;
  if (r.reveal.verdictCorrect && !alreadySolved) {
    // A correct verdict records the solve exactly once; replays never rescore.
    p = recordSolved(p, id, r.reveal.breakdown.reasonPoints > 0, new Date().toISOString()) ?? p;
  }
  await Promise.all([
    redis.set(kSess(id, g.u), JSON.stringify(r.session)),
    redis.set(kRes(id, g.u), JSON.stringify(r.reveal)),
    saveProgress(g.u, p),
    redis.del(kLock(id, g.u)),
  ]);
  // No Fond Verdicts: the correct finale verdict on the first attempt, granted by this trigger only.
  let hootUnlocked: unknown[] = [];
  if (r.reveal.verdictCorrect && !alreadySolved && id === FINALE_CASE_ID) {
    const st = await loadHootState(g.u);
    const ev = evaluateHootAchievements(st, p, { kind: 'finale-correct', firstAttempt: !priorReveal });
    if (ev.state !== st) await saveHootState(g.u, ev.state);
    hootUnlocked = ev.unlocked;
  }
  const view = campaignView(p);
  const stepView = view.steps.find((x) => x.caseId === id);
  return c.json<VerdictApi & { campaign?: unknown }>({
    status: 'ok',
    session: r.session,
    reveal: r.reveal,
    campaign: {
      justSolved: r.reveal.verdictCorrect && !alreadySolved,
      pageRecovered: r.reveal.verdictCorrect && !alreadySolved && stepView ? `page-${stepView.page.number}` : null,
      palaceJustOpened: !g.p.flags[CAMPAIGN.palaceGate.flag] && view.palaceOpen,
      choicePending: stepView?.choicePending ?? null,
      ending: view.ending,
      hootUnlocked,
    },
  });
});

/** Puzzles are server-authoritative: the client sends fragment ids or decoded text, never a flag. */
campaign.post('/case/:id/puzzle/fragment', async (c) => {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json({ status: 'error', message: g.error }, g.code);
  const body = await c.req.json<{ order?: string[] }>().catch(() => ({} as { order?: string[] }));
  if (!Array.isArray(body.order)) return c.json({ status: 'error', message: 'order required' }, 400);
  const s = await loadSession(id, g.u, g.mc);
  const r = solveFragmentPuzzle(g.mc, s, body.order);
  if (!r.ok) return c.json({ status: 'error', message: r.message }, 400);
  await redis.set(kSess(id, g.u), JSON.stringify(r.session));
  return c.json({ status: 'ok', session: r.session, reveal: r.reveal });
});

campaign.post('/case/:id/puzzle/cipher', async (c) => {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json({ status: 'error', message: g.error }, g.code);
  const body = await c.req.json<{ text?: string }>().catch(() => ({} as { text?: string }));
  if (typeof body.text !== 'string') return c.json({ status: 'error', message: 'text required' }, 400);
  const s = await loadSession(id, g.u, g.mc);
  const r = solveCipher(g.mc, s, body.text);
  if (!r.ok) return c.json({ status: 'error', message: r.message }, 400);
  await redis.set(kSess(id, g.u), JSON.stringify(r.session));
  return c.json({ status: 'ok', session: r.session, reveal: r.reveal });
});

campaign.post('/case/:id/puzzle/:pid', async (c) => {
  const id = c.req.param('id') ?? '';
  const pid = c.req.param('pid') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json({ status: 'error', message: g.error }, g.code);
  const body = await c.req.json<{ answer?: unknown }>().catch(() => ({} as { answer?: unknown }));
  const s = await loadSession(id, g.u, g.mc);
  const r = solvePuzzle(g.mc, s, pid, body.answer);
  if (!r.ok) return c.json({ status: 'error', message: r.message }, 400);
  if (r.session !== s) await redis.set(kSess(id, g.u), JSON.stringify(r.session));
  return c.json({ status: 'ok', solved: r.solved, message: r.message, ...(r.detail !== undefined ? { detail: r.detail } : {}), session: r.session, ...(r.entry ? { entry: r.entry } : {}), ...(r.card ? { card: r.card } : {}) });
});

const boardCtx = (mc: (typeof CAMPAIGN_CASES)[string], s: { notebook: Array<{ ref: string }> }, flags: ReturnType<typeof flagSet>) => {
  const pub = toPublic(mc, flags);
  return { pub, ctx: { caseId: mc.id, known: new Set(s.notebook.map((n) => n.ref)), verdictIds: pub.verdicts.map((v) => v.id), reasonIds: pub.reasons.map((r) => r.id), maxSupport: pub.maxSupport, maxContradictions: pub.maxContradictions } };
};

/** Deduction board: stored per player and case. The server owns the hint counter and the tier. */
campaign.get('/case/:id/board', async (c) => {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json({ status: 'error', message: g.error }, g.code);
  const s = await loadSession(id, g.u, g.mc);
  const raw = await redis.get(kBoard(id, g.u));
  let board: unknown = null;
  if (raw) { try { board = JSON.parse(raw); } catch { board = null; } }
  return c.json({ status: 'ok', board, hintsUsed: s.hintsUsed ?? 0, tier: effectiveTier('campaign', undefined) });
});

campaign.put('/case/:id/board', async (c) => {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json({ status: 'error', message: g.error }, g.code);
  const s = await loadSession(id, g.u, g.mc);
  if (s.done) return c.json({ status: 'error', message: 'this case is closed' }, 409);
  const body = await c.req.json<{ board?: unknown }>().catch(() => ({} as { board?: unknown }));
  const { ctx } = boardCtx(g.mc, s, flagSet(g.p));
  const r = validateBoard(body.board, ctx);
  if (!r.ok) return c.json({ status: 'error', message: r.message }, 400);
  await redis.set(kBoard(id, g.u), JSON.stringify(r.board));
  return c.json({ status: 'ok' });
});

campaign.post('/case/:id/hint', async (c) => {
  const id = c.req.param('id') ?? '';
  const g = await guard(id, true);
  if ('error' in g) return c.json({ status: 'error', message: g.error }, g.code);
  const s = await loadSession(id, g.u, g.mc);
  if (s.done) return c.json({ status: 'error', message: 'this case is closed' }, 409);
  const d = hintDecision(effectiveTier('campaign', undefined), s.hintsUsed ?? 0);
  if (!d.allowed) return c.json({ status: 'error', message: d.reason }, 409);
  const raw = await redis.get(kBoard(id, g.u));
  let stored: unknown = null;
  if (raw) { try { stored = JSON.parse(raw); } catch { stored = null; } }
  const { pub, ctx } = boardCtx(g.mc, s, flagSet(g.p));
  const v = validateBoard(stored ?? emptyBoard(g.mc.id), ctx);
  if (!v.ok) return c.json({ status: 'error', message: v.message }, 400);
  const hint = boardHint({ evidence: pub.evidence, questions: pub.questions, characters: pub.characters, known: ctx.known }, v.board, d.level);
  const next = { ...s, hintsUsed: (s.hintsUsed ?? 0) + 1 };
  await redis.set(kSess(id, g.u), JSON.stringify(next));
  return c.json({ status: 'ok', hint, hintsUsed: next.hintsUsed });
});

campaign.post('/choice', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in to Reddit to play the campaign' }, 401);
  const body = await c.req.json<{ choiceId?: string; setsFlag?: string }>().catch(() => ({} as { choiceId?: string; setsFlag?: string }));
  if (typeof body.choiceId !== 'string' || typeof body.setsFlag !== 'string')
    return c.json({ status: 'error', message: 'choiceId and setsFlag required' }, 400);
  const p = await currentProgress(u);
  const p2 = applyChoice(p, body.choiceId, body.setsFlag);
  if (!p2) return c.json({ status: 'error', message: 'that choice is not available' }, 400);
  await saveProgress(u, p2);
  return c.json({ status: 'ok', view: campaignView(p2), pendingChoices: pendingChoicesView(p2) });
});

campaign.post('/open-note', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in to Reddit to play the campaign' }, 401);
  const body = await c.req.json<{ caseId?: string }>().catch(() => ({} as { caseId?: string }));
  if (typeof body.caseId !== 'string' || !CAMPAIGN_CASES[body.caseId])
    return c.json({ status: 'error', message: 'caseId required' }, 400);
  const p = await currentProgress(u);
  const p2 = openNote(p, body.caseId);
  if (p2 !== p) await saveProgress(u, p2);
  return c.json({ status: 'ok', opened: p2.notesOpened });
});

/** Ending card payload: the engine's ending plus the Hoot epilogue slot and the E5 hook.
 *  The epilogue and E5 variant key off the player's hoot_path choice; nothing is named before
 *  the finale because this route returns no ending content until the finale is solved. */
campaign.get('/ending', async (c) => {
  const u = await user();
  const p = await currentProgress(u);
  const view = campaignView(p);
  if (!view.ending) return c.json({ status: 'ok', ending: null, epilogue: null, e5: null });
  const hoot = await loadHootState(u);
  const opt = HOOT.choice.options.find((o) => o.setsFlag === hoot.choice);
  const e5ready = allSeals(p) && hoot.choice !== null;
  return c.json({
    status: 'ok',
    ending: view.ending,
    epilogue: opt?.epilogue ?? null,
    e5: e5ready
      ? { key: HOOT.endingE5.key, name: HOOT.endingE5.name, text: HOOT.endingE5.text, variant: HOOT.endingE5.variants[hoot.choice as string] ?? null }
      : null,
  });
});

campaign.post('/ending-seen', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ status: 'error', message: 'log in to Reddit to play the campaign' }, 401);
  const p = await currentProgress(u);
  const view = campaignView(p);
  if (view.ending && p.endingSeen !== view.ending.key) {
    await saveProgress(u, { ...p, endingSeen: view.ending.key });
  }
  return c.json({ status: 'ok', endingSeen: view.ending?.key ?? p.endingSeen });
});


