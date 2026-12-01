import type { MysteryCase } from './engine.ts';
import { MERCHANT_CHEST } from './merchant-chest.ts';
import m2 from './cases/mystery-002.json' with { type: 'json' };
import m3 from './cases/mystery-003.json' with { type: 'json' };
import m4 from './cases/mystery-004.json' with { type: 'json' };
import m5 from './cases/mystery-005.json' with { type: 'json' };
import m6 from './cases/mystery-006.json' with { type: 'json' };
import m7 from './cases/mystery-007.json' with { type: 'json' };
import m8 from './cases/mystery-008.json' with { type: 'json' };
import m9 from './cases/mystery-009.json' with { type: 'json' };
import m10 from './cases/mystery-010.json' with { type: 'json' };

/** Order is the daily rotation order. Append only: reordering changes which case is "today". */
export const MYSTERIES: MysteryCase[] = [MERCHANT_CHEST, m2 as unknown as MysteryCase, m3 as unknown as MysteryCase, m4 as unknown as MysteryCase, m5 as unknown as MysteryCase, m6 as unknown as MysteryCase, m7 as unknown as MysteryCase, m8 as unknown as MysteryCase, m9 as unknown as MysteryCase, m10 as unknown as MysteryCase];

export const MYSTERY_EPOCH_MS = Date.UTC(2026, 11, 1); // first rotation day: 2026-12-01 (UTC)
export function mysteryIndexForDay(nowMs: number, n = MYSTERIES.length): number {
  const d = Math.floor((nowMs - MYSTERY_EPOCH_MS) / 86400000);
  return ((d % n) + n) % n;
}
export function mysteryForDay(nowMs: number): MysteryCase { return MYSTERIES[mysteryIndexForDay(nowMs)]!; }
export function utcDate(nowMs: number): string { return new Date(nowMs).toISOString().slice(0, 10); }
