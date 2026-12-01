/**
 * Personal adventure state (versioned, per player). Pure functions only: the server stores the JSON in Redis,
 * the client only displays it. PERSONAL results never enter ranked boards.
 */
export const WORLD_VERSION = 1;
export const SPECIALIZATIONS = [
  { id: 'investigator', name: 'Investigator', perk: 'Practice only: the notebook marks which witness a clue came from.' },
  { id: 'judge', name: 'Judge', perk: 'Practice only: a one-line reminder of what the verdict must explain.' },
  { id: 'explorer', name: 'Explorer', perk: 'Practice only: unlock side cases one step earlier on the map.' },
  { id: 'strategist', name: 'Strategist', perk: 'Practice only: a running count of questions left per witness.' },
] as const;
export type SpecId = (typeof SPECIALIZATIONS)[number]['id'];

export type Tier = 'gentle' | 'standard' | 'sharp';
export type CaseRecord = { id: string; seed: number; tier: Tier; score: number | null; verdictCorrect: boolean | null; at: string };
export type PlayerWorld = {
  v: number; spec: SpecId | null; tier: Tier; tierLocked: boolean;
  current: CaseRecord | null;           // persisted assignment: same on refresh/return
  history: CaseRecord[];                // finished personal cases (practice replays are not listed twice for rewards)
  flags: Record<string, boolean>;       // narrative decisions and relationships
  notebook: Record<string, string[]>;   // caseId -> saved note ids
  regions: string[];                    // unlocked map regions
};
export const emptyWorld = (): PlayerWorld => ({ v: WORLD_VERSION, spec: null, tier: 'standard', tierLocked: false, current: null, history: [], flags: {}, notebook: {}, regions: ['old-city'] });

/** Load any stored shape (missing fields, older versions, garbage) into the current version without losing progress. */
export function migrateWorld(raw: unknown): PlayerWorld {
  const base = emptyWorld();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PlayerWorld>;
  return {
    ...base, ...r, v: WORLD_VERSION,
    spec: SPECIALIZATIONS.some((s) => s.id === r.spec) ? (r.spec as SpecId) : null,
    tier: r.tier === 'gentle' || r.tier === 'sharp' ? r.tier : 'standard',
    history: Array.isArray(r.history) ? r.history : [],
    flags: r.flags && typeof r.flags === 'object' ? r.flags : {},
    notebook: r.notebook && typeof r.notebook === 'object' ? r.notebook : {},
    regions: Array.isArray(r.regions) && r.regions.length ? r.regions : base.regions,
    current: r.current && typeof r.current === 'object' ? r.current : null,
  };
}

/** 32-bit FNV-1a. Deterministic across runtimes. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/** Seed is fixed by (user, case, attempt index): refresh cannot reroll it. */
export const seedFor = (user: string, caseId: string, attempt: number): number => hash32(`${user}|${caseId}|${attempt}`);

/** Transparent tier rule from the last three scores. Never applied to ranked play. */
export function tierFor(history: CaseRecord[]): Tier {
  const s = history.filter((h) => h.score !== null).slice(-3).map((h) => h.score as number);
  if (s.length < 2) return 'standard';
  const avg = s.reduce((a, b) => a + b, 0) / s.length;
  return avg >= 85 ? 'sharp' : avg < 50 ? 'gentle' : 'standard';
}
/** What a tier changes in PERSONAL play: question budget and a hint. */
export const TIER_RULES: Record<Tier, { budgetDelta: number; hint: boolean; blurb: string }> = {
  gentle: { budgetDelta: 2, hint: true, blurb: 'Two extra questions and one hint, because your last scores were under 50.' },
  standard: { budgetDelta: 0, hint: false, blurb: 'The standard case.' },
  sharp: { budgetDelta: -1, hint: false, blurb: 'One fewer question, because your last scores averaged 85 or more.' },
};

/**
 * Next personal case: never one already finished, deterministic for (user, history length), and stable
 * because the server stores it in `current`. Returns null when the pool is exhausted.
 */
export function pickNext(user: string, w: PlayerWorld, pool: string[]): string | null {
  const done = new Set(w.history.map((h) => h.id));
  const left = pool.filter((id) => !done.has(id));
  if (!left.length) return null;
  return left[hash32(`${user}|next|${w.history.length}`) % left.length]!;
}
