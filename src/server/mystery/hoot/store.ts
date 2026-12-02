/** Per-player Hoot state. Separate from campaign flags and from PlayerWorld.
 *  Fixed contract for the parallel Hoot builders: load/save only; evaluation lives elsewhere. */
import { redis } from '@devvit/web/server';
import type { HootState } from '../../../shared/hoot-types.ts';

const key = (username: string) => `hoot:state:${username}`;
const EMPTY: HootState = { seenHints: [], choice: null, achievements: [] };

export async function loadHootState(username: string): Promise<HootState> {
  const raw = await redis.get(key(username));
  if (!raw) return { ...EMPTY };
  try { return { ...EMPTY, ...(JSON.parse(raw) as Partial<HootState>) }; } catch { return { ...EMPTY }; }
}

export async function saveHootState(username: string, state: HootState): Promise<void> {
  await redis.set(key(username), JSON.stringify(state));
}
