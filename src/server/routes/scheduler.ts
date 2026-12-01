import { Hono } from 'hono';
import { createTodaysPost } from '../core/post';

export const scheduler = new Hono();

scheduler.post('/daily-post', async (c) => {
  try {
    const { id, existed } = await createTodaysPost(Date.now());
    return c.json({ status: 'ok', postId: id, existed });
  } catch (e) {
    console.error('daily-post scheduler failed', e);
    return c.json({ status: 'error' }, 500);
  }
});
