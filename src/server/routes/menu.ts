import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createTodaysPost } from '../core/post';

export const menu = new Hono();

menu.post('/post-today', async (c) => {
  try {
    const { id, existed } = await createTodaysPost(Date.now());
    return c.json<UiResponse>(
      existed
        ? { showToast: "Today's case is already posted" , navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${id.replace(/^t3_/, '')}` }
        : { navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${id.replace(/^t3_/, '')}` },
      200,
    );
  } catch (e) {
    console.error('post-today failed', e);
    return c.json<UiResponse>({ showToast: 'Failed to create the post' }, 400);
  }
});

menu.post('/post-case-form', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'postCaseForm',
        form: {
          title: 'Post a specific case',
          fields: [
            {
              name: 'caseId',
              label: 'Case ID (for example case-001; see docs/CONTENT.md)',
              type: 'string',
              required: true,
            },
            {
              name: 'bonus',
              label: 'Bonus case (does not affect streaks)',
              type: 'boolean',
            },
          ],
        },
      },
    },
    200,
  );
});
