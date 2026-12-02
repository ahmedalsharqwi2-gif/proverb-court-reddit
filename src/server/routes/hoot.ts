/** Hoot routes, mounted at /api/campaign/hoot. State is per player in `hoot:state:<user>`, separate from campaign flags.
 *  POST /choice is added by the confession builder (merged by the integrator). */
import { Hono } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import { migrateCampaign } from '../mystery/campaign.ts';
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
  const st = await loadHootState(u);
  // The NX key is the truth for the choice; the HootState copy is derived.
  const chosen = await redis.get(kChoice(u));
  if (chosen) st.choice = chosen;
  const body: HootStateApi = { ...st, ...(await availability(u)) };
  return c.json(body);
});

const kChoice = (u: string) => `hoot:choice:${u}`;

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
  const st = await loadHootState(u);
  if (st.choice !== stored) {
    st.choice = stored;
    const ACH: Record<string, string> = { hoot_stay: 'second-perch', hoot_time: 'time-is-a-gentleman' };
    const ach = ACH[stored];
    if (ach && HOOT_CONTENT.achievements.some((a) => a.id === ach) && !st.achievements.includes(ach)) st.achievements.push(ach);
    await saveHootState(u, st);
    // The ending epilogue keys off the campaign flag with the same name.
    const raw = await redis.get(`camp:p:${u}`);
    const p = migrateCampaign(raw ? (JSON.parse(raw) as never) : null);
    if (!p.flags[stored]) { p.flags[stored] = true; await redis.set(`camp:p:${u}`, JSON.stringify(p)); }
  }
  return c.json({ ok: true, choice: stored });
});

hoot.get('/content', (c) => c.json(HOOT_CONTENT));

/** Body {id: "caseId:intro|outro"}. The client only calls this when the overlay was shown and not skipped. */
hoot.post('/hint-seen', async (c) => {
  const u = await user();
  let id: unknown;
  try { id = ((await c.req.json()) as { id?: unknown }).id; } catch { return c.json({ ok: false }, 400); }
  const st = await loadHootState(u);
  const r = withHintSeen(st, HOOT_CONTENT.hintLines, id);
  if (!r.ok) return c.json({ ok: false }, 400);
  if (r.state !== st) await saveHootState(u, r.state);
  return c.json({ ok: true, seenHints: r.state.seenHints });
});
