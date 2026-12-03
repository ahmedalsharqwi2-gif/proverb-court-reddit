import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { getCase } from '../../shared/content';
import { dateString } from '../../shared/rotation';
import { redis } from '@devvit/web/server';

export const forms = new Hono();

forms.post('/post-case-submit', async (c) => {
  let values: { caseId?: string; bonus?: boolean };
  try {
    // Devvit posts the submitted form values as the body itself; accept a wrapped { values } too.
    const body = await c.req.json<{ caseId?: string; bonus?: boolean; values?: { caseId?: string; bonus?: boolean } }>();
    values = body.values ?? body;
  } catch {
    return c.json<UiResponse>({ showToast: 'Bad form payload' }, 400);
  }
  const caseId = (values.caseId ?? '').trim();
  const dc = getCase(caseId);
  if (!dc) {
    return c.json<UiResponse>({ showToast: `Unknown case ID: ${caseId || '(empty)'}` }, 400);
  }
  try {
    const date = dateString(Date.now());
    const post = await redditPost(caseId, date, Boolean(values.bonus));
    return c.json<UiResponse>(
      { navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id.replace(/^t3_/, '')}` },
      200,
    );
  } catch (e) {
    console.error('post-case-submit failed', e);
    return c.json<UiResponse>({ showToast: 'Failed to create the post' }, 400);
  }
});

async function redditPost(caseId: string, date: string, bonus: boolean) {
  const { reddit } = await import('@devvit/web/server');
  const post = await reddit.submitCustomPost({
    title: bonus
      ? `⚖️ Daily Verdict - ${getCase(caseId)!.title} (bonus case)`
      : `⚖️ Daily Verdict - ${getCase(caseId)!.title} (${date})`, // manual stand-in dailies keep their real post date
    subredditName: context.subredditName,
  });
  await redis.set(`postcase:${post.id}`, JSON.stringify({ caseId, date, bonus: bonus || undefined }));
  return post;
}
