import type { DailyCase } from './types';
import casesJson from './cases.json';

export const CASES: DailyCase[] = casesJson as DailyCase[];

export function getCase(id: string): DailyCase | undefined {
  return CASES.find((c) => c.id === id);
}
