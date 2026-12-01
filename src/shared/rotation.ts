import type { DailyCase } from './types';

// Deterministic daily rotation. Day 0 = 2026-12-01 UTC.
export const EPOCH_MS = Date.UTC(2026, 11, 1);
export const DAY_MS = 24 * 60 * 60 * 1000;

export function utcMidnight(ms: number): number {
  return Math.floor(ms / DAY_MS) * DAY_MS;
}

export function dateString(ms: number): string {
  return new Date(utcMidnight(ms)).toISOString().slice(0, 10);
}

export function dayIndex(ms: number): number {
  return Math.floor((utcMidnight(ms) - EPOCH_MS) / DAY_MS);
}

export function caseForDay(cases: DailyCase[], ms: number): { c: DailyCase; date: string } {
  if (cases.length === 0) throw new Error('no cases');
  const i = ((dayIndex(ms) % cases.length) + cases.length) % cases.length;
  const c = cases[i];
  if (!c) throw new Error('no case for index');
  return { c, date: dateString(ms) };
}

// Compute the current streak: consecutive scheduled days, counting back from
// today (or yesterday, if today's case has not been answered yet).
export function computeStreak(answeredDates: Set<string>, nowMs: number): number {
  let cursor = utcMidnight(nowMs);
  if (!answeredDates.has(dateString(cursor))) cursor -= DAY_MS;
  let streak = 0;
  while (answeredDates.has(dateString(cursor))) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}
