// SURVIVAL MODE rules (pure, no I/O). A run is consecutive correct verdicts until the first wrong one.
// Design choice: ONE LIFE (sudden death). The first wrong verdict ends the run; a run's score is the number
// of correct verdicts in a row. Survival never touches ranked or personal data.
/** FNV-1a, same function as world.ts hash32 (copied so this file has no runtime imports). */
const hash32 = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export const SURVIVAL_LIVES = 1;
export const BOARD_SIZE = 10;

export type SurvivalCurrent = { id: string; done: boolean; correct: boolean | null };
export type SurvivalState = {
  v: 1;
  runNo: number;          // 0-based index of the current/last run
  streak: number;         // correct verdicts in the current run
  played: string[];       // case ids already used in this run (never repeated within a run)
  lives: number;
  over: boolean;          // run has ended (wrong verdict or pool exhausted)
  cleared: boolean;       // run ended because no unplayed case was left
  cur: SurvivalCurrent | null;
  best: number;           // best finished-or-ongoing streak for this user
  runs: number;           // runs started
  lastRun: number | null; // final streak of the most recent ended run
};

export const emptySurvival = (): SurvivalState => ({ v: 1, runNo: 0, streak: 0, played: [], lives: SURVIVAL_LIVES, over: false, cleared: false, cur: null, best: 0, runs: 0, lastRun: null });

export function migrateSurvival(raw: unknown): SurvivalState {
  const e = emptySurvival();
  if (!raw || typeof raw !== 'object') return e;
  const r = raw as Partial<SurvivalState>;
  const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : d);
  const cur = r.cur && typeof r.cur === 'object' && typeof (r.cur as SurvivalCurrent).id === 'string'
    ? { id: (r.cur as SurvivalCurrent).id, done: !!(r.cur as SurvivalCurrent).done, correct: typeof (r.cur as SurvivalCurrent).correct === 'boolean' ? (r.cur as SurvivalCurrent).correct : null }
    : null;
  return {
    v: 1, runNo: num(r.runNo, 0), streak: num(r.streak, 0), played: Array.isArray(r.played) ? r.played.filter((x) => typeof x === 'string') : [],
    lives: num(r.lives, SURVIVAL_LIVES), over: !!r.over, cleared: !!r.cleared, cur, best: num(r.best, 0), runs: num(r.runs, 0),
    lastRun: typeof r.lastRun === 'number' ? r.lastRun : null,
  };
}

/** Deterministic pick for (user, run, step) among cases not yet played this run. Null when none are left. */
export function pickSurvivalCase(user: string, s: SurvivalState, pool: string[]): string | null {
  const used = new Set(s.played);
  const left = pool.filter((id) => !used.has(id));
  if (!left.length) return null;
  return left[hash32(`${user}|survival|${s.runNo}|${s.played.length}`) % left.length]!;
}

/** Begin a run (or continue from a finished case). Never discards an unfinished case. */
export function advance(user: string, s: SurvivalState, pool: string[]): SurvivalState {
  if (s.cur && !s.cur.done) return s;
  let n = s;
  if (s.over) n = { ...emptySurvival(), runNo: s.runNo + 1, best: s.best, runs: s.runs, lastRun: s.lastRun };
  const id = pickSurvivalCase(user, n, pool);
  if (!id) return { ...n, over: true, cleared: true, cur: null, lastRun: n.streak };
  return { ...n, runs: n.cur === null && n.played.length === 0 ? n.runs + 1 : n.runs, cur: { id, done: false, correct: null }, played: [...n.played, id] };
}

/** Record the verdict on the current case. Correct extends the run; wrong spends the life and ends it. */
export function recordVerdict(s: SurvivalState, correct: boolean): SurvivalState {
  if (!s.cur || s.cur.done || s.over) return s;
  const cur = { ...s.cur, done: true, correct };
  if (correct) { const streak = s.streak + 1; return { ...s, streak, best: Math.max(s.best, streak), cur }; }
  const lives = Math.max(0, s.lives - 1);
  return lives > 0 ? { ...s, lives, cur } : { ...s, lives: 0, over: true, cur, lastRun: s.streak };
}

export type BoardRow = { user: string; best: number };
/** Sort best-run rows: highest first, ties by name for a stable display. */
export function rankBoard(rows: BoardRow[], limit = BOARD_SIZE): BoardRow[] {
  return rows.filter((r) => r.best > 0).sort((a, b) => b.best - a.best || a.user.localeCompare(b.user)).slice(0, limit);
}
