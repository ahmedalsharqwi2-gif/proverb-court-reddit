import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import { getCase } from '../../shared/content';
import { REASONINGS } from '../../shared/types';
import type {
  AnswerRequest,
  AnswerResponse,
  ArchiveEntry,
  ArchiveResponse,
  InitResponse,
  RevealResponse,
} from '../../shared/types';
import {
  bindToday,
  buildResults,
  getBinding,
  postedArchive,
  recordAnswer,
  toPublic,
} from '../core/store';

export const api = new Hono();

async function currentUsername(): Promise<string> {
  try {
    return (await reddit.getCurrentUsername()) ?? 'anonymous';
  } catch {
    return 'anonymous';
  }
}

api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<InitResponse>({ status: 'error', message: 'postId missing from context' }, 400);
  }
  const nowMs = Date.now();
  try {
    const binding = (await getBinding(postId)) ?? (await bindToday(postId, nowMs));
    const dc = getCase(binding.caseId);
    if (!dc) {
      return c.json<InitResponse>({ status: 'error', message: 'case not found' }, 404);
    }
    const username = await currentUsername();
    const results = await buildResults(dc, username, nowMs);
    const answered = results.choice !== '';
    const base = {
      status: 'ok' as const,
      postId,
      username,
      caseData: toPublic(dc, binding.date),
      serverTime: new Date(nowMs).toISOString(),
    };
    if (answered) {
      return c.json<InitResponse>({ ...base, answered: true, results });
    }
    return c.json<InitResponse>({
      ...base,
      answered: false,
      totalVotes: results.totalVotes,
    });
  } catch (e) {
    console.error('init failed', e);
    return c.json<InitResponse>({ status: 'error', message: 'initialization failed' }, 500);
  }
});

api.post('/answer', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<AnswerResponse>({ status: 'error', message: 'postId missing from context' }, 400);
  }
  let body: AnswerRequest;
  try {
    body = await c.req.json<AnswerRequest>();
  } catch {
    return c.json<AnswerResponse>({ status: 'error', message: 'invalid JSON body' }, 400);
  }
  const nowMs = Date.now();
  const binding = await getBinding(postId);
  if (!binding) {
    return c.json<AnswerResponse>({ status: 'error', message: 'this post has no case yet' }, 400);
  }
  if (body.caseId !== binding.caseId) {
    return c.json<AnswerResponse>({ status: 'error', message: 'case mismatch for this post' }, 400);
  }
  const dc = getCase(body.caseId);
  if (!dc) {
    return c.json<AnswerResponse>({ status: 'error', message: 'unknown case' }, 404);
  }
  if (!dc.options.some((o) => o.id === body.choice)) {
    return c.json<AnswerResponse>({ status: 'error', message: 'unknown option' }, 400);
  }
  if (body.reasoning !== undefined && !REASONINGS.includes(body.reasoning)) {
    return c.json<AnswerResponse>({ status: 'error', message: 'unknown reasoning' }, 400);
  }
  const username = await currentUsername();
  if (username === 'anonymous') {
    return c.json<AnswerResponse>(
      { status: 'error', message: 'You need to be logged in to Reddit to deliver a verdict' },
      401,
    );
  }
  await recordAnswer(dc, binding, username, body.choice, body.reasoning, nowMs);
  const results = await buildResults(dc, username, nowMs);
  return c.json<AnswerResponse>({ status: 'ok', results });
});

api.get('/archive', async (c) => {
  const nowMs = Date.now();
  const username = await currentUsername();
  const posted = await postedArchive();
  const entries: ArchiveEntry[] = [];
  for (const { id, date } of posted) {
    const dc = getCase(id)!;
    const choice = await buildResults(dc, username, nowMs).then((r) => r.choice);
    entries.push({
      id,
      date,
      title: dc.title,
      region: dc.region,
      answered: choice !== '',
      correct: choice === '' ? null : choice === dc.answer,
    });
  }
  return c.json<ArchiveResponse>({ status: 'ok', entries });
});

api.get('/reveal/:caseId', async (c) => {
  const { postId } = context;
  const caseId = c.req.param('caseId');
  const dc = getCase(caseId);
  if (!dc) {
    return c.json<RevealResponse>({ status: 'error', message: 'unknown case' }, 404);
  }
  const nowMs = Date.now();
  const username = await currentUsername();
  const posted = await postedArchive();
  const entry = posted.find((p) => p.id === caseId);
  const mine = await buildResults(dc, username, nowMs);
  // Reveal is allowed when the case was posted on an earlier day, or the user
  // already answered it. The case currently live on this post stays sealed.
  const liveBinding = postId ? await getBinding(postId) : null;
  const isLiveHere = liveBinding?.caseId === caseId;
  if (mine.choice === '' && (!entry || (isLiveHere && entry.date === liveBinding?.date))) {
    return c.json<RevealResponse>(
      { status: 'error', message: 'this case is still sealed - deliver your verdict first' },
      403,
    );
  }
  return c.json<RevealResponse>({
    status: 'ok',
    caseData: toPublic(dc, entry?.date ?? mine.answeredDates[0] ?? ''),
    explanation: dc.explanation,
    sources: dc.sources,
    answer: dc.answer,
    distribution: mine.distribution,
    totalVotes: mine.totalVotes,
  });
});
