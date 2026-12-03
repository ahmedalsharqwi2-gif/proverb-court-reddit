import { CASES } from '../shared/content';
import { caseForDay } from '../shared/rotation';
import type { PublicCase } from '../shared/types';

// Local-screenshot mock only. It is imported dynamically behind a build-time flag (DV_MOCK=1), so the production
// bundle never contains the case data (answers and explanations stay on the server).
// ---------- mock API for local screenshots (never used on Reddit) ----------
function mockCase(): { c: (typeof CASES)[number]; date: string } {
  const today = caseForDay(CASES, Date.now());
  const forced = new URLSearchParams(location.search).get('case'); // dev screenshots: ?case=case-NNN
  if (forced) { const c = CASES.find((x) => x.id === forced); if (c) return { c, date: today.date }; }
  return today;
}
export async function mockApi(path: string, init?: RequestInit): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 60));
  const { c, date } = mockCase();
  const pub: PublicCase = {
    id: c.id, title: c.title, region: c.region, scenario: c.scenario,
    evidence: c.evidence.map((e) => ({ ...e })), options: c.options, difficulty: c.difficulty, date,
  };
  // ?longtext=N (dev screenshots only): pad the first clue to N chars to prove any-length rendering.
  const pad = Number(new URLSearchParams(location.search).get('longtext') || 0);
  if (pad > 0 && pub.evidence[0]) {
    const filler = ' The court records repeat the same steady detail, line after line, so the testimony stays complete.';
    while (pub.evidence[0].text.length < pad) pub.evidence[0].text += filler;
    pub.evidence[0].text = pub.evidence[0].text.slice(0, pad);
  }
  const dist: Record<string, number> = {};
  c.options.forEach((o, i) => { dist[o.id] = [41, 27, 19, 13][i] ?? 5; });
  if (path === '/api/init') {
    const answered = new URLSearchParams(location.search).get('mock') === '2';
    if (answered) {
      return {
        status: 'ok', postId: 'mock', username: 'court_reporter',
        caseData: pub, answered: true, serverTime: new Date().toISOString(),
        results: {
          choice: c.options[1]?.id ?? 'a', correct: (c.options[1]?.id ?? 'a') === c.answer,
          explanation: c.explanation, sources: c.sources, answer: c.answer,
          distribution: dist, totalVotes: 100, reasons: { experience: 30, pattern: 25, logic: 33, gut: 12 },
          streak: 4, answeredDates: [],
        },
      };
    }
    return { status: 'ok', postId: 'mock', username: 'court_reporter', caseData: pub, answered: false, totalVotes: 87, serverTime: new Date().toISOString() };
  }
  if (path === '/api/answer') {
    // ?anon simulates a signed-out player, for local testing of the login wall.
    if (new URLSearchParams(location.search).has('anon')) {
      return { status: 'error', message: 'You need to be logged in to Reddit to deliver a verdict' };
    }
    const req = JSON.parse(String(init?.body ?? '{}')) as { choice: string };
    return {
      status: 'ok',
      results: {
        choice: req.choice, correct: req.choice === c.answer,
        explanation: c.explanation, sources: c.sources, answer: c.answer,
        distribution: dist, totalVotes: 100, reasons: { experience: 30, pattern: 25, logic: 33, gut: 12 },
        streak: 4, answeredDates: [],
      },
    };
  }
  if (path === '/api/archive') {
    return {
      status: 'ok',
      entries: CASES.slice(0, 5).map((x, i) => ({
        id: x.id, date: `2026-11-2${i}`, title: x.title, region: x.region,
        answered: i % 2 === 0, correct: i % 2 === 0 ? i === 0 : null,
      })),
    };
  }
  if (path.startsWith('/api/reveal/')) {
    const x = CASES.find((k) => k.id === path.split('/').pop()) ?? c;
    return {
      status: 'ok',
      caseData: { id: x.id, title: x.title, region: x.region, scenario: x.scenario, evidence: x.evidence, options: x.options, difficulty: x.difficulty, date: '2026-11-20' },
      explanation: x.explanation, sources: x.sources, answer: x.answer,
      distribution: dist, totalVotes: 64,
    };
  }
  return { status: 'error', message: 'mock: unknown path' };
}

