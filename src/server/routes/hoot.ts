/** Hoot routes, mounted at /api/campaign/hoot. State is per player in `hoot:state:<user>`, separate from campaign flags.
 *  POST /choice is added by the confession builder (merged by the integrator). */
import { Hono } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { migrateCampaign } from '../mystery/campaign.ts';
import type { CampaignProgress } from '../../shared/campaign-types.ts';
import { achievementViews, evaluateHootAchievements } from '../mystery/hoot/achievements.ts';
import { visibleHints } from '../mystery/hoot/visibility.ts';
import { campaignView } from '../mystery/campaign.ts';
import { loadHootState, saveHootState } from '../mystery/hoot/store.ts';
import { withHintSeen } from '../../shared/hoot-hints.ts';
import type { HootContent, HootStateApi } from '../../shared/hoot-types.ts';
import contentJson from '../mystery/hoot/content.json' with { type: 'json' };

export const hoot = new Hono();
export const HOOT_CONTENT = contentJson as unknown as HootContent;

async function user(): Promise<string> {
  try { return (await reddit.getCurrentUsername()) ?? 'anonymous'; } catch { return 'anonymous'; }
}

/** Availability flags are filled by the confession/E5 builders; until then they stay false (never advertise a scene that is not wired). */
export let availability: (u: string) => Promise<{ confessionAvailable: boolean; endingE5Available: boolean }> =
  async () => ({ confessionAvailable: false, endingE5Available: false });
export const setHootAvailability = (f: typeof availability): void => { availability = f; };

hoot.get('/state', async (c) => {
  const u = await user();
  let st = await loadHootState(u);
  // The NX key is the truth for the choice; the HootState copy is derived.
  const chosen = await redis.get(kChoice(u));
  if (chosen) st = { ...st, choice: chosen };
  const ev = evaluateHootAchievements(st, await loadCampaign(u), { kind: 'snapshot' });
  if (ev.state !== st) { st = ev.state; await saveHootState(u, st); }
  const body: HootStateApi = { ...st, ...(await availability(u)) };
  return c.json(body);
});

/** Collection payload: locked achievements carry no name or flavor. Snapshot-evaluates first. */
hoot.get('/achievements', async (c) => {
  const u = await user();
  let st = await loadHootState(u);
  const ev = evaluateHootAchievements(st, await loadCampaign(u), { kind: 'snapshot' });
  if (ev.state !== st) { st = ev.state; await saveHootState(u, st); }
  return c.json({ achievements: achievementViews(st.achievements), unlocked: ev.unlocked });
});

const kChoice = (u: string) => `hoot:choice:${u}`;
const loadCampaign = async (u: string): Promise<CampaignProgress> => {
  const raw = await redis.get(`camp:p:${u}`);
  if (!raw) return migrateCampaign(null);
  try { return migrateCampaign(JSON.parse(raw) as never); } catch { return migrateCampaign(null); }
};

/** hoot_path: exactly-once, permanent, atomic. Spec: docs/hoot-choice-handler.md. */
hoot.post('/choice', async (c) => {
  const u = await user();
  if (u === 'anonymous') return c.json({ ok: false });
  let optionId: unknown;
  try { optionId = ((await c.req.json()) as { optionId?: unknown }).optionId; } catch { return c.json({ ok: false }, 400); }
  if (!HOOT_CONTENT.choice.options.some((o) => o.setsFlag === optionId)) return c.json({ ok: false }, 400);
  if (!(await availability(u)).confessionAvailable) return c.json({ ok: false });
  const key = kChoice(u);
  const won = await redis.set(key, String(optionId), { nx: true });
  const stored = won === null ? await redis.get(key) : String(optionId);
  if (!stored || stored !== optionId) return c.json({ ok: false, ...(stored ? { choice: stored } : {}) });
  const cp = await loadCampaign(u);
  // The ending epilogue keys off the campaign flag with the same name.
  if (!cp.flags[stored]) { cp.flags[stored] = true; await redis.set(`camp:p:${u}`, JSON.stringify(cp)); }
  const st0 = await loadHootState(u);
  const st = st0.choice === stored ? st0 : { ...st0, choice: stored };
  const ev = evaluateHootAchievements(st, cp, { kind: 'choice-made' });
  if (ev.state !== st0) await saveHootState(u, ev.state);
  return c.json({ ok: true, choice: stored, unlocked: ev.unlocked });
});

/** Content is gated per player: hint lines and share texts are public; the confession arc, the
 *  hoot_path choice and E5 unlock only at their moment, and achievement records never ship here
 *  (unlocked ones come from /achievements). Assertions and consistency tables stay server-side. */
/** Removes internal build notes (`engine`, and any string starting with NEEDS) before content leaves the server. */
function stripDevNotes<T>(v: T): T {
  if (Array.isArray(v)) return v.map(stripDevNotes) as unknown as T;
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (k === 'engine') continue;
      if (typeof x === 'string' && x.startsWith('NEEDS')) continue;
      out[k] = stripDevNotes(x);
    }
    return out as T;
  }
  return v;
}

hoot.get('/content', async (c) => {
  const u = await user();
  const avail = await availability(u);
  const states = Object.fromEntries(campaignView(await loadCampaign(u)).steps.map((x) => [x.caseId, x.state]));
  const body: Record<string, unknown> = {
    // Only lines whose moment was reached, never the `replay` notes (they name the twist).
    hintLines: visibleHints(HOOT_CONTENT.hintLines, states, avail.confessionAvailable),
    shareTexts: HOOT_CONTENT.shareTexts,
  };
  if (avail.confessionAvailable) { body.confession = stripDevNotes(HOOT_CONTENT.confession); body.choice = stripDevNotes(HOOT_CONTENT.choice); }
  if (avail.endingE5Available) {
    // Only the variant for the player's own choice, never the unchosen ones, and no dev notes.
    const e5 = stripDevNotes(HOOT_CONTENT.endingE5) as Record<string, unknown>;
    const chosen = (await loadHootState(u)).choice;
    const variants = (e5.variants ?? {}) as Record<string, unknown>;
    body.endingE5 = { ...e5, variants: chosen && chosen in variants ? { [chosen]: variants[chosen] } : {} };
  }
  return c.json(body);
});

/** Body {id: "caseId:intro|outro"}. The client only calls this when the overlay was shown and not skipped. */
hoot.post('/hint-seen', async (c) => {
  const u = await user();
  let id: unknown;
  try { id = ((await c.req.json()) as { id?: unknown }).id; } catch { return c.json({ ok: false }, 400); }
  const st = await loadHootState(u);
  const r = withHintSeen(st, HOOT_CONTENT.hintLines, id);
  if (!r.ok) return c.json({ ok: false }, 400);
  // A repeat hearing still counts (The Pupil's Name needs the case 3 intro heard again).
  const next = r.state === st ? { ...st, seenHints: [...st.seenHints, String(id)] } : r.state;
  const ev = evaluateHootAchievements(next, await loadCampaign(u), { kind: 'hint-seen', id: String(id) });
  await saveHootState(u, ev.state);
  return c.json({ ok: true, seenHints: ev.state.seenHints, unlocked: ev.unlocked });
});
