import './styles.css';
import { CASES } from '../shared/content';
import { caseForDay, utcMidnight, DAY_MS } from '../shared/rotation';
import type {
  AnswerResponse,
  ArchiveResponse,
  InitResponse,
  PublicCase,
  Reasoning,
  ResultsPayload,
  RevealResponse,
} from '../shared/types';

const root = document.getElementById('root')!;
const MOCK = new URLSearchParams(location.search).has('mock');

const REASONING_LABELS: Record<Reasoning, string> = {
  experience: 'I have seen this happen',
  pattern: 'The season fits the pattern',
  logic: 'The evidence points to it',
  gut: 'Just a feeling',
};

type State = {
  caseData: PublicCase | null;
  username: string;
  answered: boolean;
  results: ResultsPayload | null;
  selected: string | null;
  reasoning: Reasoning | null;
  view: 'case' | 'archive' | 'reveal';
  reveal: RevealResponse | null;
  totalVotes: number;
  error: string | null;
};

const st: State = {
  caseData: null,
  username: '',
  answered: false,
  results: null,
  selected: null,
  reasoning: null,
  view: 'case',
  reveal: null,
  totalVotes: 0,
  error: null,
};

// ---------- mock API for local screenshots (never used on Reddit) ----------
function mockCase(): { c: (typeof CASES)[number]; date: string } {
  return caseForDay(CASES, Date.now());
}
async function mockApi(path: string, init?: RequestInit): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 60));
  const { c, date } = mockCase();
  const pub: PublicCase = {
    id: c.id, title: c.title, region: c.region, scenario: c.scenario,
    evidence: c.evidence, options: c.options, difficulty: c.difficulty, date,
  };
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

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (MOCK) return (await mockApi(path, init)) as T;
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  return (await res.json()) as T;
}

// ---------- rendering ----------
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, cls?: string | null, text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function header(sub: string): HTMLElement {
  const w = el('div');
  const row = el('div', 'row');
  const g = el('span', 'gavel');
  g.id = 'gavel';
  g.innerHTML = '<svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><rect x="24" y="8" width="20" height="12" rx="3" transform="rotate(45 34 14)"/><path d="M34 30 L50 46"/><path d="M12 56 h24"/></g></svg>';
  g.style.color = 'var(--gold)';
  const h = el('h1', null, 'Daily Verdict');
  row.append(g, h);
  const s = el('p', 'muted', sub);
  w.append(row, s);
  return w;
}

function renderCase(): void {
  const cd = st.caseData!;
  root.append(header(`${cd.date} · ${cd.region}`));
  const tag = el('span', 'tag', 'Case file');
  root.append(tag);
  const h = el('h1', null, cd.title);
  root.append(h);

  const scen = el('div', 'card');
  scen.append(el('p', null, cd.scenario));
  root.append(scen);

  root.append(el('h2', null, 'Evidence'));
  const hint = el('p', 'muted', 'Tap a card to read it.');
  root.append(hint);
  cd.evidence.forEach((ev) => {
    const c = el('div', 'card evidence');
    c.tabIndex = 0;
    c.setAttribute('role', 'button');
    c.setAttribute('aria-expanded', 'false');
    const t = el('strong', null, ev.title);
    const hh = el('div', 'ev-hint', 'Tap to open');
    const b = el('div', 'ev-body');
    b.append(el('p', null, ev.text));
    c.append(t, hh, b);
    const toggle = () => {
      c.classList.toggle('open');
      c.setAttribute('aria-expanded', c.classList.contains('open') ? 'true' : 'false');
    };
    c.addEventListener('click', toggle);
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    root.append(c);
  });

  root.append(el('h2', null, 'The candidates'));
  root.append(el('p', 'muted', 'Which saying fits this case best? Deliver your verdict before you see the court record.'));
  cd.options.forEach((o) => {
    const b = el('button', 'option', o.text);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      st.selected = o.id;
      root.querySelectorAll('.option').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      submit.disabled = false;
    });
    root.append(b);
  });

  root.append(el('h2', null, 'Your reasoning (optional)'));
  const chips = el('div', 'chips');
  (Object.keys(REASONING_LABELS) as Reasoning[]).forEach((r) => {
    const ch = el('button', 'chip', REASONING_LABELS[r]);
    ch.setAttribute('aria-pressed', 'false');
    ch.addEventListener('click', () => {
      st.reasoning = st.reasoning === r ? null : r;
      chips.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      if (st.reasoning) ch.setAttribute('aria-pressed', 'true');
    });
    chips.append(ch);
  });
  root.append(chips);

  const submit = el('button', 'primary', 'Deliver the verdict');
  submit.disabled = true;
  submit.addEventListener('click', async () => {
    submit.disabled = true;
    submit.textContent = 'Delivering...';
    document.getElementById('gavel')?.classList.add('bang');
    const res = await api<AnswerResponse>('/api/answer', {
      method: 'POST',
      body: JSON.stringify({ caseId: cd.id, choice: st.selected, reasoning: st.reasoning ?? undefined }),
    });
    if (res.status === 'ok') {
      st.answered = true;
      st.results = res.results;
      render();
    } else {
      st.error = res.message;
      render();
    }
  });
  root.append(submit);

  renderFooter();
}

function bar(label: string, pct: number, isAnswer: boolean): HTMLElement {
  const row = el('div', 'bar-row');
  row.append(el('span', 'bar-label', label));
  const track = el('div', 'bar-track');
  const fill = el('div', 'bar-fill' + (isAnswer ? ' answer' : ''));
  fill.style.width = `${Math.max(1, Math.round(pct))}%`;
  track.append(fill);
  row.append(track, el('span', 'bar-pct', `${Math.round(pct)}%`));
  return row;
}

function renderResults(res: ResultsPayload, cd: PublicCase): void {
  root.append(header(`${cd.date} · ${cd.region}`));
  root.append(el('span', 'tag', 'Verdict'));
  root.append(el('h1', null, cd.title));

  const stamp = el('div', 'stamp ' + (res.correct ? 'good' : 'bad'),
    res.correct ? 'Well reasoned' : 'Overruled');
  root.append(stamp);

  const mine = cd.options.find((o) => o.id === res.choice);
  const right = cd.options.find((o) => o.id === res.answer);
  const card = el('div', 'card');
  card.append(el('p', null, `Your verdict: ${mine?.text ?? ''}`));
  card.append(el('p', null, `Court record: ${right?.text ?? ''}`));
  root.append(card);

  root.append(el('h2', null, 'Expert explanation'));
  const ex = el('div', 'card');
  ex.append(el('p', null, res.explanation));
  res.sources.forEach((s) => ex.append(el('p', 'src', `Source: ${s}`)));
  root.append(ex);

  root.append(el('h2', null, 'Community verdict'));
  const note = el('p', 'muted',
    `${res.totalVotes} verdict${res.totalVotes === 1 ? '' : 's'} so far. The most popular answer is a preference, not proof - the court record above is the sourced one.`);
  root.append(note);
  const total = Math.max(1, res.totalVotes);
  cd.options.forEach((o) => {
    const n = res.distribution[o.id] ?? 0;
    root.append(bar(o.text, (100 * n) / total, o.id === res.answer));
  });

  if (Object.keys(res.reasons).length > 0) {
    root.append(el('h2', null, 'How the community reasoned'));
    const rTotal = Object.values(res.reasons).reduce((a, b) => a + b, 0) || 1;
    (Object.keys(REASONING_LABELS) as Reasoning[]).forEach((r) => {
      const n = res.reasons[r] ?? 0;
      if (n > 0) root.append(bar(REASONING_LABELS[r], (100 * n) / rTotal, false));
    });
  }

  const row = el('div', 'row');
  row.style.marginTop = '14px';
  row.append(el('p', null, `Streak: `));
  const sc = el('span', 'count', `${res.streak} day${res.streak === 1 ? '' : 's'}`);
  row.append(sc);
  row.append(el('span', 'muted', '·'));
  const cdEl = el('span', 'count');
  cdEl.id = 'countdown';
  row.append(el('span', 'muted', 'Next case in '), cdEl);
  root.append(row);

  const share = el('button', 'primary', 'Share your result (spoiler-free)');
  share.addEventListener('click', async () => {
    const text = `I delivered my verdict in today's Daily Verdict courtroom. Streak: ${res.streak}. Same case for everyone today - what is your call?`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); share.textContent = 'Copied to clipboard'; }
    } catch { /* dismissed */ }
  });
  root.append(share);

  renderFooter();
  tickCountdown();
}

function tickCountdown(): void {
  const elc = document.getElementById('countdown');
  if (!elc) return;
  const update = () => {
    const next = utcMidnight(Date.now()) + DAY_MS;
    const s = Math.max(0, Math.floor((next - Date.now()) / 1000));
    const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
    elc.textContent = `${hh}h ${String(mm).padStart(2, '0')}m ${String(ss).padStart(2, '0')}s`;
  };
  update();
  setInterval(() => { if (document.getElementById('countdown')) update(); }, 1000);
}

function renderFooter(): void {
  const f = el('div', 'row');
  f.style.marginTop = '18px';
  const arch = el('button', 'chip', 'Previous cases');
  arch.addEventListener('click', async () => {
    st.view = 'archive';
    render();
  });
  f.append(arch);
  root.append(f);
}

async function renderArchive(): Promise<void> {
  root.append(header('Case archive'));
  root.append(el('p', 'muted', 'Past cases. Titles only - no spoilers until you open one.'));
  const res = await api<ArchiveResponse>('/api/archive');
  if (res.status !== 'ok') { root.append(el('p', null, res.message)); return; }
  if (res.entries.length === 0) {
    root.append(el('p', null, 'No past cases yet. The first one lands tomorrow.'));
  }
  res.entries.forEach((e) => {
    const b = el('button', 'arch-row card');
    const left = el('span');
    left.append(el('strong', null, e.title));
    left.append(el('span', 'muted', ` · ${e.region}`));
    const right = el('span', 'd',
      `${e.date}${e.answered ? (e.correct ? ' · decided' : ' · overruled') : ''}`);
    b.append(left, right);
    b.addEventListener('click', async () => {
      const rv = await api<RevealResponse>(`/api/reveal/${e.id}`);
      if (rv.status === 'ok') { st.reveal = rv; st.view = 'reveal'; render(); }
      else { st.error = rv.message; render(); }
    });
    root.append(b);
  });
  const back = el('button', 'chip', 'Back to today');
  back.addEventListener('click', () => { st.view = 'case'; render(); });
  root.append(back);
}

function renderReveal(rv: Extract<RevealResponse, { status: 'ok' }>): void {
  root.append(header(`${rv.caseData.date} · ${rv.caseData.region}`));
  root.append(el('span', 'tag', 'Court record'));
  root.append(el('h1', null, rv.caseData.title));
  const scen = el('div', 'card');
  scen.append(el('p', null, rv.caseData.scenario));
  root.append(scen);
  const right = rv.caseData.options.find((o) => o.id === rv.answer);
  root.append(el('h2', null, 'The fitting saying'));
  root.append(el('p', null, right?.text ?? ''));
  root.append(el('h2', null, 'Explanation'));
  const ex = el('div', 'card');
  ex.append(el('p', null, rv.explanation));
  rv.sources.forEach((s) => ex.append(el('p', 'src', `Source: ${s}`)));
  root.append(ex);
  if (rv.totalVotes > 0) {
    root.append(el('h2', null, 'How the community voted'));
    rv.caseData.options.forEach((o) => {
      const n = rv.distribution[o.id] ?? 0;
      root.append(bar(o.text, (100 * n) / rv.totalVotes, o.id === rv.answer));
    });
  }
  const back = el('button', 'chip', 'Back to archive');
  back.addEventListener('click', () => { st.view = 'archive'; render(); });
  root.append(back);
}

function render(): void {
  root.innerHTML = '';
  if (st.error) {
    root.append(header('Court adjourned'));
    root.append(el('p', null, st.error));
    const back = el('button', 'chip', 'Back');
    back.addEventListener('click', () => { st.error = null; render(); });
    root.append(back);
    return;
  }
  if (st.view === 'archive') { void renderArchive(); return; }
  if (st.view === 'reveal' && st.reveal?.status === 'ok') { renderReveal(st.reveal); return; }
  if (!st.caseData) { root.append(el('p', null, 'Opening the case file...')); return; }
  if (st.answered && st.results) renderResults(st.results, st.caseData);
  else renderCase();
}

async function boot(): Promise<void> {
  render();
  const res = await api<InitResponse>('/api/init');
  if (res.status !== 'ok') { st.error = res.message; render(); return; }
  st.caseData = res.caseData;
  st.username = res.username;
  if (res.answered) { st.answered = true; st.results = res.results; }
  else st.totalVotes = res.totalVotes;
  render();
}

void boot();
