// Local stand-in for @devvit/web/server used ONLY by the dev harness and integration tests (never shipped).
const kv = new Map<string, string>(); const hashes = new Map<string, Map<string, string>>(); const zsets = new Map<string, Map<string, number>>();
export let currentUser = 'devplayer';
export const setUser = (u: string) => { currentUser = u; };
export const reset = () => { kv.clear(); hashes.clear(); zsets.clear(); };
export const keys = () => [...kv.keys()]; // test-only: enumerate stored keys
export const reddit = { getCurrentUsername: async () => (currentUser === 'anonymous' ? undefined : currentUser) };
export const context = { postId: 't3_dev' };
export const redis = {
  get: async (k: string) => kv.get(k) ?? undefined,
  set: async (k: string, v: string, o?: { nx?: boolean }) => { if (o?.nx && kv.has(k)) return null; kv.set(k, v); return 'OK'; },
  del: async (...k: string[]) => { k.forEach((x) => kv.delete(x)); },
  incrBy: async (k: string, n: number) => { const v = Number(kv.get(k) ?? 0) + n; kv.set(k, String(v)); return v; },
  hGet: async (k: string, f: string) => hashes.get(k)?.get(f) ?? undefined,
  hGetAll: async (k: string) => Object.fromEntries(hashes.get(k) ?? []),
  hSet: async (k: string, o: Record<string, string>) => { const h = hashes.get(k) ?? new Map(); Object.entries(o).forEach(([a, b]) => h.set(a, b)); hashes.set(k, h); },
  hIncrBy: async (k: string, f: string, n: number) => { const h = hashes.get(k) ?? new Map(); const v = Number(h.get(f) ?? 0) + n; h.set(f, String(v)); hashes.set(k, h); return v; },
  zAdd: async (k: string, ...m: Array<{ member: string; score: number }>) => { const z = zsets.get(k) ?? new Map(); m.forEach((x) => z.set(x.member, x.score)); zsets.set(k, z); },
  zIncrBy: async (k: string, member: string, n: number) => { const z = zsets.get(k) ?? new Map(); const v = (z.get(member) ?? 0) + n; z.set(member, v); zsets.set(k, z); return v; },
  zRange: async (k: string, start: number, stop: number, o?: { reverse?: boolean }) => {
    const arr = [...(zsets.get(k) ?? [])].map(([member, score]) => ({ member, score })).sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
    if (o?.reverse) arr.reverse(); return arr.slice(start, stop + 1);
  },
};
