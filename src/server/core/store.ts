import { redis } from '@devvit/web/server';
import { CASES, getCase } from '../../shared/content';
import { caseForDay, computeStreak, dateString } from '../../shared/rotation';
import type {
  DailyCase,
  PublicCase,
  Reasoning,
  ResultsPayload,
} from '../../shared/types';

export type Binding = { caseId: string; date: string; bonus?: boolean };

const kPost = (postId: string) => `postcase:${postId}`;
const kLock = (caseId: string, user: string) => `lock:${caseId}:${user}`;
const kAns = (caseId: string) => `uans:${caseId}`;
const kVotes = (caseId: string) => `votes:${caseId}`;
const kReasons = (caseId: string) => `reasons:${caseId}`;
const kDays = (user: string) => `udays:${user}`;
const kPosted = 'posted';
const kDayPost = (date: string) => `daypost:${date}`;

export function toPublic(c: DailyCase, date: string): PublicCase {
  return {
    id: c.id,
    title: c.title,
    region: c.region,
    scenario: c.scenario,
    evidence: c.evidence,
    options: c.options,
    difficulty: c.difficulty,
    date,
  };
}

export async function getBinding(postId: string): Promise<Binding | null> {
  const raw = await redis.get(kPost(postId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Binding;
  } catch {
    return null;
  }
}

export async function bindToday(postId: string, nowMs: number): Promise<Binding> {
  const { c, date } = caseForDay(CASES, nowMs);
  const binding: Binding = { caseId: c.id, date };
  await redis.set(kPost(postId), JSON.stringify(binding));
  await redis.hSet(kPosted, { [c.id]: date });
  return binding;
}

export async function markPosted(caseId: string, date: string, postId: string): Promise<void> {
  await redis.hSet(kPosted, { [caseId]: date });
  await redis.set(kDayPost(date), postId);
}

export async function dayAlreadyPosted(date: string): Promise<string | null> {
  return (await redis.get(kDayPost(date))) ?? null;
}

async function distribution(caseId: string): Promise<{ votes: Record<string, number>; total: number }> {
  const raw = (await redis.hGetAll(kVotes(caseId))) as Record<string, string> | undefined;
  const votes: Record<string, number> = {};
  let total = 0;
  for (const [k, v] of Object.entries(raw ?? {})) {
    const n = parseInt(v, 10) || 0;
    votes[k] = n;
    total += n;
  }
  return { votes, total };
}

async function reasonsMap(caseId: string): Promise<Record<string, number>> {
  const raw = (await redis.hGetAll(kReasons(caseId))) as Record<string, string> | undefined;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw ?? {})) out[k] = parseInt(v, 10) || 0;
  return out;
}

export async function answeredDates(user: string): Promise<string[]> {
  const raw = (await redis.hGetAll(kDays(user))) as Record<string, string> | undefined;
  return Object.keys(raw ?? {}).sort();
}

export async function buildResults(
  c: DailyCase,
  user: string,
  nowMs: number,
): Promise<ResultsPayload> {
  const [{ votes, total }, reasons, dates, choice] = await Promise.all([
    distribution(c.id),
    reasonsMap(c.id),
    answeredDates(user),
    redis.hGet(kAns(c.id), user),
  ]);
  return {
    choice: choice ?? '',
    correct: choice === c.answer,
    explanation: c.explanation,
    sources: c.sources,
    answer: c.answer,
    distribution: votes,
    totalVotes: total,
    reasons,
    streak: computeStreak(new Set(dates), nowMs),
    answeredDates: dates,
  };
}

export type AnswerError = { error: string };

export async function recordAnswer(
  c: DailyCase,
  binding: Binding,
  user: string,
  choice: string,
  reasoning: Reasoning | undefined,
  nowMs: number,
): Promise<'created' | 'duplicate'> {
  const guard = await redis.set(kLock(c.id, user), '1', { nx: true });
  if (guard === null || guard === undefined) return 'duplicate';
  await Promise.all([
    redis.hSet(kAns(c.id), { [user]: choice }),
    redis.hIncrBy(kVotes(c.id), choice, 1),
    reasoning ? redis.hIncrBy(kReasons(c.id), reasoning, 1) : Promise.resolve(),
    binding.bonus
      ? Promise.resolve()
      : redis.hSet(kDays(user), { [binding.date]: '1' }),
  ]);
  void nowMs;
  return 'created';
}

export async function postedArchive(): Promise<{ id: string; date: string }[]> {
  const raw = (await redis.hGetAll(kPosted)) as Record<string, string> | undefined;
  const out: { id: string; date: string }[] = [];
  for (const [id, date] of Object.entries(raw ?? {})) {
    if (getCase(id)) out.push({ id, date });
  }
  out.sort((a, b) => (a.date < b.date ? 1 : -1));
  return out;
}

export { dateString };
