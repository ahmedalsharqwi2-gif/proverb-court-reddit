/** Hoot routes, mounted at /api/campaign/hoot. State is per player in `hoot:state:<user>`, separate from campaign flags.
 *  POST /choice is added by the confession builder (merged by the integrator). */
import { Hono } from 'hono';
import { reddit } from '@devvit/web/server';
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
  const body: HootStateApi = { ...st, ...(await availability(u)) };
  return c.json(body);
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
