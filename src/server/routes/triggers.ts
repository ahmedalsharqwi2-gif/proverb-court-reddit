import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { createTodaysPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const { id, existed } = await createTodaysPost(Date.now());
    return c.json<TriggerResponse>({
      status: 'success',
      message: existed ? `Today's post already exists (${id})` : `Created today's post ${id}`,
    });
  } catch (e) {
    console.error('on-app-install failed', e);
    return c.json<TriggerResponse>({ status: 'error', message: 'Failed to create the first post' }, 400);
  }
});
