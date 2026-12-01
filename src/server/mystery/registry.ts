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
import m012 from './cases/mystery-012.json' with { type: 'json' };
import m014 from './cases/mystery-014.json' with { type: 'json' };
import m015 from './cases/mystery-015.json' with { type: 'json' };
import m016 from './cases/mystery-016.json' with { type: 'json' };
import m071 from './cases/mystery-071.json' with { type: 'json' };
import m072 from './cases/mystery-072.json' with { type: 'json' };
import m073 from './cases/mystery-073.json' with { type: 'json' };
import m075 from './cases/mystery-075.json' with { type: 'json' };
import m051 from './cases/mystery-051.json' with { type: 'json' };
import m053 from './cases/mystery-053.json' with { type: 'json' };
import m054 from './cases/mystery-054.json' with { type: 'json' };
import m055 from './cases/mystery-055.json' with { type: 'json' };
import m057 from './cases/mystery-057.json' with { type: 'json' };
import m058 from './cases/mystery-058.json' with { type: 'json' };
import m060 from './cases/mystery-060.json' with { type: 'json' };
import m017 from './cases/mystery-017.json' with { type: 'json' };
import m076 from './cases/mystery-076.json' with { type: 'json' };
import m077 from './cases/mystery-077.json' with { type: 'json' };
import m078 from './cases/mystery-078.json' with { type: 'json' };
import m079 from './cases/mystery-079.json' with { type: 'json' };
import m080 from './cases/mystery-080.json' with { type: 'json' };
import m018 from './cases/mystery-018.json' with { type: 'json' };
import m019 from './cases/mystery-019.json' with { type: 'json' };
import m020 from './cases/mystery-020.json' with { type: 'json' };
import m056 from './cases/mystery-056.json' with { type: 'json' };
import m061 from './cases/mystery-061.json' with { type: 'json' };
import m062 from './cases/mystery-062.json' with { type: 'json' };
import m063 from './cases/mystery-063.json' with { type: 'json' };
import m064 from './cases/mystery-064.json' with { type: 'json' };
import m065 from './cases/mystery-065.json' with { type: 'json' };
import m066 from './cases/mystery-066.json' with { type: 'json' };
import m067 from './cases/mystery-067.json' with { type: 'json' };
import m068 from './cases/mystery-068.json' with { type: 'json' };
import m069 from './cases/mystery-069.json' with { type: 'json' };
import m052 from './cases/mystery-052.json' with { type: 'json' };
import m059 from './cases/mystery-059.json' with { type: 'json' };
import m070 from './cases/mystery-070.json' with { type: 'json' };
import m081 from './cases/mystery-081.json' with { type: 'json' };
import m083 from './cases/mystery-083.json' with { type: 'json' };
import m084 from './cases/mystery-084.json' with { type: 'json' };
import m085 from './cases/mystery-085.json' with { type: 'json' };
import m082 from './cases/mystery-082.json' with { type: 'json' };
import m031 from './cases/mystery-031.json' with { type: 'json' };
import m032 from './cases/mystery-032.json' with { type: 'json' };
import m033 from './cases/mystery-033.json' with { type: 'json' };
import m034 from './cases/mystery-034.json' with { type: 'json' };
import m037 from './cases/mystery-037.json' with { type: 'json' };
import m035 from './cases/mystery-035.json' with { type: 'json' };
import m036 from './cases/mystery-036.json' with { type: 'json' };
import m038 from './cases/mystery-038.json' with { type: 'json' };
import m040 from './cases/mystery-040.json' with { type: 'json' };
import m041 from './cases/mystery-041.json' with { type: 'json' };
import m042 from './cases/mystery-042.json' with { type: 'json' };
import m043 from './cases/mystery-043.json' with { type: 'json' };
import m044 from './cases/mystery-044.json' with { type: 'json' };
import m045 from './cases/mystery-045.json' with { type: 'json' };
import m046 from './cases/mystery-046.json' with { type: 'json' };
import m047 from './cases/mystery-047.json' with { type: 'json' };
import m049 from './cases/mystery-049.json' with { type: 'json' };
import m050 from './cases/mystery-050.json' with { type: 'json' };
import m048 from './cases/mystery-048.json' with { type: 'json' };
import m096 from './cases/mystery-096.json' with { type: 'json' };
import m097 from './cases/mystery-097.json' with { type: 'json' };
import m098 from './cases/mystery-098.json' with { type: 'json' };
import m099 from './cases/mystery-099.json' with { type: 'json' };
import m100 from './cases/mystery-100.json' with { type: 'json' };
import m039 from './cases/mystery-039.json' with { type: 'json' };

/** Order is the daily rotation order. Append only: reordering changes which case is "today". */
export const MYSTERIES: MysteryCase[] = [MERCHANT_CHEST, m2 as unknown as MysteryCase, m3 as unknown as MysteryCase, m4 as unknown as MysteryCase, m5 as unknown as MysteryCase, m6 as unknown as MysteryCase, m7 as unknown as MysteryCase, m8 as unknown as MysteryCase, m9 as unknown as MysteryCase, m10 as unknown as MysteryCase, m012 as unknown as MysteryCase, m014 as unknown as MysteryCase, m015 as unknown as MysteryCase, m016 as unknown as MysteryCase, m071 as unknown as MysteryCase, m072 as unknown as MysteryCase, m073 as unknown as MysteryCase, m075 as unknown as MysteryCase, m051 as unknown as MysteryCase, m053 as unknown as MysteryCase, m054 as unknown as MysteryCase, m055 as unknown as MysteryCase, m057 as unknown as MysteryCase, m058 as unknown as MysteryCase, m060 as unknown as MysteryCase, m017 as unknown as MysteryCase, m076 as unknown as MysteryCase, m077 as unknown as MysteryCase, m078 as unknown as MysteryCase, m079 as unknown as MysteryCase, m080 as unknown as MysteryCase, m018 as unknown as MysteryCase, m019 as unknown as MysteryCase, m020 as unknown as MysteryCase, m056 as unknown as MysteryCase, m061 as unknown as MysteryCase, m062 as unknown as MysteryCase, m063 as unknown as MysteryCase, m064 as unknown as MysteryCase, m065 as unknown as MysteryCase, m066 as unknown as MysteryCase, m067 as unknown as MysteryCase, m068 as unknown as MysteryCase, m069 as unknown as MysteryCase, m052 as unknown as MysteryCase, m059 as unknown as MysteryCase, m070 as unknown as MysteryCase, m081 as unknown as MysteryCase, m083 as unknown as MysteryCase, m084 as unknown as MysteryCase, m085 as unknown as MysteryCase, m082 as unknown as MysteryCase, m031 as unknown as MysteryCase, m032 as unknown as MysteryCase, m033 as unknown as MysteryCase, m034 as unknown as MysteryCase, m037 as unknown as MysteryCase, m039 as unknown as MysteryCase, m035 as unknown as MysteryCase, m036 as unknown as MysteryCase, m038 as unknown as MysteryCase, m040 as unknown as MysteryCase, m041 as unknown as MysteryCase, m042 as unknown as MysteryCase, m043 as unknown as MysteryCase, m044 as unknown as MysteryCase, m045 as unknown as MysteryCase, m046 as unknown as MysteryCase, m047 as unknown as MysteryCase, m049 as unknown as MysteryCase, m050 as unknown as MysteryCase, m048 as unknown as MysteryCase, m096 as unknown as MysteryCase, m097 as unknown as MysteryCase, m098 as unknown as MysteryCase, m099 as unknown as MysteryCase, m100 as unknown as MysteryCase];

export const MYSTERY_EPOCH_MS = Date.UTC(2026, 11, 1); // first rotation day: 2026-12-01 (UTC)
export function mysteryIndexForDay(nowMs: number, n = MYSTERIES.length): number {
  const d = Math.floor((nowMs - MYSTERY_EPOCH_MS) / 86400000);
  return ((d % n) + n) % n;
}
export function mysteryForDay(nowMs: number): MysteryCase { return MYSTERIES[mysteryIndexForDay(nowMs)]!; }
export function utcDate(nowMs: number): string { return new Date(nowMs).toISOString().slice(0, 10); }
