import type { Context, Next } from 'hono';
import { reddit, redis } from '@devvit/web/server';

/** Lightweight per-player abuse protection on mutating API calls (fixed one-minute window).
 *  Costs one Redis INCR per request (+ one EXPIRE per window): cheap enough for Devvit's free tier.
 *  Normal play never approaches the limit; it only stops scripted floods (e.g. verdict or
 *  puzzle brute-force). Fails OPEN if Redis hiccups: availability beats strictness for a game. */
const WINDOW_S = 60;
const LIMIT = 90; // mutating calls per minute per player

export async function rateLimit(c: Context, next: Next): Promise<Response | void> {
  if (c.req.method === 'GET' || c.req.method === 'HEAD') return next();
  try {
    const u = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const bucket = Math.floor(Date.now() / (WINDOW_S * 1000));
    const key = `rl:m:${u}:${bucket}`;
    const n = await redis.incrBy(key, 1);
    if (n === 1) { try { await (redis as { expire?: (k: string, s: number) => Promise<unknown> }).expire?.(key, WINDOW_S + 10); } catch { /* expiry is best-effort */ } }
    if (n > LIMIT) return c.json({ status: 'error', message: 'Slow down a little. The court will still be here.' }, 429);
  } catch { /* fail open */ }
  return next();
}
