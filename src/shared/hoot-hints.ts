/** Pure Hoot hint helpers (no I/O): lookup, pose mapping, seen-id validation, share text. Shared by server, client and tests. */
import type { HootContent, HootHintLine, HootShareText, HootState } from './hoot-types.ts';

export type HootPose = 'smile' | 'sad' | 'regretful' | 'resolute';
export type HintWhere = 'intro' | 'outro';

export const hintId = (caseId: string, where: HintWhere): string => `${caseId}:${where}`;
export const isWhere = (w: unknown): w is HintWhere => w === 'intro' || w === 'outro';

export function findHint(hints: HootHintLine[], caseId: string, where: HintWhere): HootHintLine | undefined {
  return hints.find((h) => h.case === caseId && h.where === where);
}

/** Maps the writer's expression note onto one of the four Muse poses (first matching rule wins). */
export function poseFor(expression: string): HootPose {
  const e = expression.toLowerCase();
  if (/(worry|grief|bowed|flat|subdued|quiet|sad)/.test(e)) return 'sad';
  if (/(still|bluff|level|smooth|grave|watchful)/.test(e)) return 'regretful';
  if (/(steady|certain|puffed|unafraid|taller)/.test(e)) return 'resolute';
  return 'smile';
}

/** Records a hint as seen only when the id names a real hint line. Idempotent; never mutates the input. */
export function withHintSeen(state: HootState, hints: HootHintLine[], id: unknown): { state: HootState; ok: boolean } {
  if (typeof id !== 'string') return { state, ok: false };
  const m = /^(.+):(intro|outro)$/.exec(id);
  if (!m || !findHint(hints, m[1]!, m[2] as HintWhere)) return { state, ok: false };
  if (state.seenHints.includes(id)) return { state, ok: true };
  return { state: { ...state, seenHints: [...state.seenHints, id] }, ok: true };
}

/** Share text verbatim from content.json; only the [score] placeholder is filled (clamped 0..100). */
export function shareTextFor(texts: HootShareText[], id: string, score?: number): string | null {
  const t = texts.find((x) => x.id === id);
  if (!t) return null;
  const s = typeof score === 'number' && Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : null;
  if (t.text.includes('[score]')) return s === null ? null : t.text.replace('[score]', String(s));
  return t.text;
}

export type { HootContent };
