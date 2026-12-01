import { reddit, context } from '@devvit/web/server';
import { CASES, getCase } from '../../shared/content';
import { caseForDay } from '../../shared/rotation';
import { markPosted, dayAlreadyPosted } from './store';
import { redis } from '@devvit/web/server';

export async function createCasePost(caseId: string, date: string): Promise<{ id: string }> {
  const dc = getCase(caseId);
  if (!dc) throw new Error(`unknown case ${caseId}`);
  const post = await reddit.submitCustomPost({
    title: `⚖️ Daily Verdict - ${dc.title} (${date})`,
    subredditName: context.subredditName,
  });
  await redis.set(`postcase:${post.id}`, JSON.stringify({ caseId, date }));
  await markPosted(caseId, date, post.id);
  return { id: post.id };
}

export async function createTodaysPost(nowMs: number): Promise<{ id: string; existed: boolean }> {
  const { c, date } = caseForDay(CASES, nowMs);
  const existing = await dayAlreadyPosted(date);
  if (existing) return { id: existing, existed: true };
  const { id } = await createCasePost(c.id, date);
  return { id, existed: false };
}
