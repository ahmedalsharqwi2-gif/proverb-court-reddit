/**
 * Server-side puzzle checks. Pure TypeScript, no DOM.
 * Answers live only in the full specs (server). The client gets publicSpec(...) output.
 * Note: hash32 is a fast non-secret hash. It keeps the answer out of the payload, it is not cryptography.
 * Never send a full spec (answerHash, differences, order) to the client.
 */

/** 32-bit FNV-1a (copied from world.ts so this file stands alone). */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/** Shared fields. hints[0..2]: nudge, narrower, and the path to the answer (never the answer). */
type Base = { id: string; purpose: string; hints: string[] };

// ---------- lock ----------
export type LockSpec = Base & { digits: number; hint: string; answerHash: string };
export type LockPublic = Omit<LockSpec, 'answerHash'>;
export type LockResult = { correct: boolean; malformed: boolean };

export const lockHash = (id: string, answer: string): string => hash32(`${id}|${answer}`).toString(16).padStart(8, '0');
/** Build a spec from a plain answer (authoring helper, server side). */
export function makeLock(id: string, purpose: string, hints: string[], hint: string, answer: string): LockSpec {
  return { id, purpose, hints, digits: answer.length, hint, answerHash: lockHash(id, answer) };
}
export function lockCheck(spec: LockSpec, guess: unknown): LockResult {
  if (typeof guess !== 'string' || guess.length !== spec.digits || !/^[0-9]+$/.test(guess)) return { correct: false, malformed: true };
  return { correct: lockHash(spec.id, guess) === spec.answerHash, malformed: false };
}
export function lockPublic(spec: LockSpec): LockPublic {
  const { answerHash: _omit, ...rest } = spec;
  return { ...rest, hints: [...spec.hints] };
}

// ---------- compare ----------
export type CompareSpec = Base & { a: string[]; b: string[]; differences: number[] };
export type ComparePublic = Omit<CompareSpec, 'differences'>;
export type CompareResult = { correct: boolean; missed: number[]; wrong: number[] };

/** picked = line indexes the player marked as "differs". */
export function compareCheck(spec: CompareSpec, picked: unknown): CompareResult {
  const n = Math.min(spec.a.length, spec.b.length);
  const truth = new Set(spec.differences);
  if (!Array.isArray(picked)) return { correct: false, missed: [...truth].sort((x, y) => x - y), wrong: [] };
  const valid = new Set<number>();
  const wrong = new Set<number>();
  for (const p of picked) {
    if (Number.isInteger(p) && p >= 0 && p < n) valid.add(p as number);
    else if (typeof p === 'number' && Number.isFinite(p)) wrong.add(p);
  }
  for (const v of valid) if (!truth.has(v)) wrong.add(v);
  const missed = [...truth].filter((t) => !valid.has(t)).sort((x, y) => x - y);
  const w = [...wrong].sort((x, y) => x - y);
  return { correct: missed.length === 0 && w.length === 0, missed, wrong: w };
}
export function comparePublic(spec: CompareSpec): ComparePublic {
  const { differences: _omit, ...rest } = spec;
  return { ...rest, a: [...spec.a], b: [...spec.b], hints: [...spec.hints] };
}

// ---------- timeline ----------
export type TimelineEvent = { id: string; text: string };
export type TimelineSpec = Base & { events: TimelineEvent[]; order: string[] };
export type TimelinePublic = Omit<TimelineSpec, 'order'>;
export type TimelineResult = { correct: boolean; firstWrongIndex: number };

/** firstWrongIndex is -1 when correct. Malformed input counts as wrong at index 0 (or first bad slot). */
export function timelineCheck(spec: TimelineSpec, given: unknown): TimelineResult {
  if (!Array.isArray(given)) return { correct: false, firstWrongIndex: 0 };
  for (let i = 0; i < spec.order.length; i++) {
    if (given[i] !== spec.order[i]) return { correct: false, firstWrongIndex: i };
  }
  if (given.length !== spec.order.length) return { correct: false, firstWrongIndex: spec.order.length };
  return { correct: true, firstWrongIndex: -1 };
}
/** Deterministic shuffle (seeded mulberry32 over hash32). Never returns the solved order when it can be avoided. */
export function timelinePublic(spec: TimelineSpec, seed: number | string): TimelinePublic {
  const s = typeof seed === 'number' ? seed >>> 0 : hash32(seed);
  let t = (s ^ hash32(spec.id)) >>> 0;
  const rnd = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const ev = spec.events.map((e) => ({ ...e }));
  for (let i = ev.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ev[i], ev[j]] = [ev[j]!, ev[i]!]; }
  if (ev.length > 1 && ev.every((e, i) => e.id === spec.order[i])) ev.push(ev.shift()!);
  const { order: _omit, ...rest } = spec;
  return { ...rest, events: ev, hints: [...spec.hints] };
}
