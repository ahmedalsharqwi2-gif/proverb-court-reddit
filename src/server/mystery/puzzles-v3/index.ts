/** Server-only answer keys for all V3 puzzles. Never import this file from src/client. */
import docs from './docs.json' with { type: 'json' };
import marks from './marks.json' with { type: 'json' };
import seals from './seals.json' with { type: 'json' };
import scale from './scale.json' with { type: 'json' };
import inn from './inn.json' with { type: 'json' };
import confront from './confront.json' with { type: 'json' };
import board from './board.json' with { type: 'json' };
import { setSpecs, publicSpec as publicB, check as checkB, isKey as isB } from '../../../shared/puzzles-v3b.ts';
import { publicSpec as publicA, check as checkA } from '../../../shared/puzzles-v3.ts';
import { setSpecs as setBoard, publicSpec as publicC, check as checkC, isKey as isC } from '../../../shared/puzzles-v3c.ts';
import type { PuzzleKey } from '../../../shared/puzzles-v3.ts';

setSpecs({ docs, marks, seals } as never);
setBoard({ board } as never);
const keysA: Record<string, PuzzleKey> = {
  scale: scale as unknown as PuzzleKey, inn: inn as unknown as PuzzleKey, confront: confront as unknown as PuzzleKey,
};
export const V3_KINDS = ['docs', 'marks', 'seals', 'scale', 'inn', 'confront', 'board'] as const;
export type V3Kind = (typeof V3_KINDS)[number];
/** Public spec for the client (no answers). null when the kind has no key file. */
export function publicSpec(kind: string): unknown {
  if (isB(kind)) return publicB(kind);
  if (isC(kind)) return publicC(kind);
  const k = keysA[kind];
  return k ? publicA(k) : null;
}
/** Pure check. `detail` is passed through to the client (tilt, replies...). */
export function check(kind: string, answer: unknown, visible?: ReadonlySet<string>): { correct: boolean; message?: string; detail?: unknown } {
  if (isB(kind)) return checkB(kind, answer);
  if (isC(kind)) return checkC(kind, answer, visible);
  const k = keysA[kind];
  return k ? checkA(k, answer) : { correct: false, message: 'Unknown puzzle.' };
}
/** The key's own finding text, for building the case's finding card. */
export function findingOf(kind: string): { title: string; glance: string; detail: string } | null {
  const k = (keysA[kind] ?? ({ docs, marks, seals } as Record<string, unknown>)[kind]) as { finding?: { title: string; glance: string; detail: string } } | undefined;
  return k?.finding ?? null;
}
/** Inn records are only shown once the evidence they come from has been inspected. */
export function recordEvidence(kind: string): Record<string, string> {
  if (kind !== 'inn') return {};
  return Object.fromEntries((inn as unknown as { records: Array<{ id: string; evidence: string }> }).records.map((r) => [r.id, r.evidence]));
}
