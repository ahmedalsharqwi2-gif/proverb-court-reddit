import { monthNote, splitProverb } from '../shared/option-view';
import './styles.css';
import './share.css';
import { openHub, openMystery } from './mystery';
import { showTour } from './tour';
import { tourSeen, setTourPlayer } from './tour-steps';
import { play, unlock, isMuted, setMuted } from './audio';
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

type Stage = 'open' | 'case' | 'evidence' | 'pick' | 'reason' | 'verdict';
type State = {
  mystery?: boolean;
  stage: Stage;
  seen: Set<number>;
  celebrating: boolean;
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
  stage: 'open',
  seen: new Set<number>(),
  celebrating: false,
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
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PARAMS = new URLSearchParams(location.search);

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, cls?: string | null, text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const ICONS: Record<string, string> = {
  thermo: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  people: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
  rain: '<path d="M7 15a4 4 0 0 1-.5-8A6 6 0 0 1 18 6a4.5 4.5 0 0 1 0 9z"/><path d="M8 19l1-2M12 20l1-2M16 19l1-2"/>',
  wheat: '<path d="M12 22V8"/><path d="M12 8c-3 0-4-3-4-5 3 0 4 2 4 5zM12 8c3 0 4-3 4-5-3 0-4 2-4 5zM12 14c-3 0-4-3-4-5 3 0 4 2 4 5zM12 14c3 0 4-3 4-5-3 0-4 2-4 5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  snow: '<path d="M12 2v20M3 7l18 10M21 7L3 17"/>',
  wave: '<path d="M2 9c3-3 5 3 8 0s5 3 8 0 3 1 4 0M2 15c3-3 5 3 8 0s5 3 8 0 3 1 4 0"/>',
  bird: '<path d="M3 8c3 0 5 3 9 3s6-3 9-3c-1 5-4 9-9 9S4 13 3 8z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>',
  scroll: '<path d="M6 3h12v14a4 4 0 0 1-4 4H6a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3z"/><path d="M10 8h5M10 12h5"/>',
  puzzle: '<path d="M4 8h5a2 2 0 1 1 4 0h5v5a2 2 0 1 0 0 4v3H4z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 3 1 3h6s0-2 1-3a6 6 0 0 0-4-10z"/>',
  clover: '<circle cx="9" cy="9" r="3.5"/><circle cx="15" cy="9" r="3.5"/><circle cx="9" cy="15" r="3.5"/><circle cx="15" cy="15" r="3.5"/>',
  flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 2 2 3 2 0-3-1-4 0-7z"/>',
  hourglass: '<path d="M6 2h12M6 22h12M7 2c0 6 5 6 5 10s-5 4-5 10M17 2c0 6-5 6-5 10s5 4 5 10"/>',
  books: '<path d="M4 4h5v16H4zM9 4h5v16H9zM15 6l5 1-3 14-5-1z"/>',
  share: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.5 10.5l7-3M8.5 13.5l7 3"/>',
  scales: '<path d="M12 3v18M6 21h12M4 7h16"/><path d="M4 7l-2 7a3 3 0 0 0 6 0zM20 7l-2 7a3 3 0 0 0 6 0z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  cross: '<path d="M6 6l12 12M18 6L6 18"/>',
  star: '<path d="M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
  hammer: '<path d="M13 3l8 8-3 3-8-8zM4 21l7-7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};
function ico(name: string, size = 22): string {
  return `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
}

type Mood = 'think' | 'happy' | 'sad';

/** Original mascot: Judge Hoot, an owl in a wig and robe. */
function judge(mood: Mood, size = 120): HTMLElement {
  const wrap = el('div', `judge judge-${mood}`);
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', 'Judge Hoot, the owl judge');
  const eyes = mood === 'happy'
    ? '<path d="M64 92 q12 -16 24 0" fill="none" stroke="#2b1a10" stroke-width="6" stroke-linecap="round"/><path d="M112 92 q12 -16 24 0" fill="none" stroke="#2b1a10" stroke-width="6" stroke-linecap="round"/>'
    : `<circle cx="76" cy="92" r="9" fill="#2b1a10"/><circle cx="124" cy="92" r="9" fill="#2b1a10"/><circle cx="79" cy="88" r="3" fill="#fff"/><circle cx="127" cy="88" r="3" fill="#fff"/>`;
  const brows = mood === 'sad'
    ? '<path d="M58 70 l28 8" stroke="#4a2c1a" stroke-width="5" stroke-linecap="round"/><path d="M142 70 l-28 8" stroke="#4a2c1a" stroke-width="5" stroke-linecap="round"/>'
    : mood === 'think'
      ? '<path d="M60 74 l26 -6" stroke="#4a2c1a" stroke-width="5" stroke-linecap="round"/><path d="M114 68 l26 4" stroke="#4a2c1a" stroke-width="5" stroke-linecap="round"/>'
      : '';
  const tear = mood === 'sad' ? '<path class="tear" d="M70 108 q-6 12 0 16 q6 -4 0 -16z" fill="#4cc3e8"/>' : '';
  wrap.innerHTML = `<svg viewBox="0 0 200 210" width="${size}" height="${size * 1.05}" aria-hidden="true">
    <path d="M30 210 q0 -58 70 -62 q70 4 70 62z" fill="#7a1f45"/>
    <path d="M78 150 l22 26 l22 -26 l-10 -6 h-24z" fill="#fff3d6"/>
    <circle cx="100" cy="164" r="6" fill="#f2b431"/>
    <path d="M44 60 l-14 -26 l34 14z M156 60 l14 -26 l-34 14z" fill="#b9733a"/>
    <ellipse cx="100" cy="100" rx="62" ry="58" fill="#d9944f"/>
    <ellipse cx="100" cy="116" rx="40" ry="30" fill="#f6d9a8"/>
    <g fill="#fff" stroke="#e3d2b0" stroke-width="3">
      <circle cx="46" cy="70" r="16"/><circle cx="34" cy="96" r="16"/><circle cx="38" cy="124" r="14"/>
      <circle cx="154" cy="70" r="16"/><circle cx="166" cy="96" r="16"/><circle cx="162" cy="124" r="14"/>
      <circle cx="72" cy="46" r="17"/><circle cx="100" cy="40" r="18"/><circle cx="128" cy="46" r="17"/>
    </g>
    <circle cx="76" cy="92" r="21" fill="#fff"/><circle cx="124" cy="92" r="21" fill="#fff"/>
    <circle cx="76" cy="92" r="23" fill="none" stroke="#f2b431" stroke-width="4"/><circle cx="124" cy="92" r="23" fill="none" stroke="#f2b431" stroke-width="4"/>
    <path d="M99 92 h2" stroke="#f2b431" stroke-width="4"/>
    <g class="eyes">${eyes}</g>${brows}${tear}
    <path d="M90 112 l10 18 l10 -18z" fill="#f2b431" stroke="#c98a12" stroke-width="2" stroke-linejoin="round"/>
    <g class="mini-gavel"><rect x="150" y="150" width="34" height="16" rx="4" fill="#4a2c1a" transform="rotate(-35 167 158)"/><rect x="158" y="160" width="7" height="40" rx="3" fill="#7a4a24" transform="rotate(-35 167 158)"/></g>
  </svg>`;
  return wrap;
}

/** Gavel: the head is a cylinder with its axis vertical at impact and the handle horizontal, held at its right end
 *  (pivot 204,110). The head's bottom END FACE lands flat on the sound block (top y=150), then it bounces a little.
 *  The handle never stands vertically above the head. */
export const GAVEL_PIVOT = '204px 110px';
function gavelSvg(): string {
  return '<svg viewBox="-15 0 230 200" width="195" height="170" aria-hidden="true"><g class="g-arm"><rect x="100" y="104" width="104" height="12" rx="6" fill="#8a5a2b"/><rect x="79" y="70" width="42" height="80" rx="9" fill="#4a2c1a"/><rect x="79" y="70" width="42" height="12" rx="5" fill="#f2b431"/><rect x="79" y="138" width="42" height="12" rx="5" fill="#f2b431"/><rect x="86" y="86" width="5" height="48" rx="2.5" fill="#6b4226"/></g><rect x="30" y="150" width="140" height="26" rx="8" fill="#7a4a24"/><rect x="38" y="150" width="124" height="8" rx="4" fill="#f2b431"/></svg>';
}

const EV_ICONS: Array<[RegExp, string]> = [
  [/thermo|temperat|degree|cold|heat/i, 'thermo'], [/street|vendor|people|crowd|market/i, 'people'],
  [/cloud|sky|haze|fog/i, 'cloud'], [/wind|gale|breeze|storm/i, 'wind'], [/rain|drizzle|shower|flood/i, 'rain'],
  [/field|farm|crop|harvest|wheat|orchard|grain/i, 'wheat'], [/sun|sunset|sunrise|dawn/i, 'sun'],
  [/snow|frost|ice/i, 'snow'], [/sea|water|river|nile|tide|wave/i, 'wave'], [/bird|animal|insect|cat|dog|swallow/i, 'bird'],
  [/calendar|month|date|season|almanac/i, 'calendar'], [/moon|night|star/i, 'moon'],
];
const EV_FALLBACK = ['search', 'scroll', 'puzzle', 'eye'];
function evIcon(title: string, i: number): string {
  for (const [re, ic] of EV_ICONS) if (re.test(title)) return ic;
  return EV_FALLBACK[i % EV_FALLBACK.length] ?? 'search';
}

const REASON_ICONS: Record<Reasoning, string> = { experience: 'eye', pattern: 'calendar', logic: 'bulb', gut: 'clover' };

const STAGES: Stage[] = ['case', 'evidence', 'pick', 'reason', 'verdict'];
const STAGE_NAMES = ['Case', 'Evidence', 'Saying', 'Reason', 'Verdict'];

/** Arabic and its English translation each get their own line, with the right direction and language tag. */
function proverbText(text: string, cls = 'opt-text'): HTMLElement {
  const parts = splitProverb(text);
  if (!parts) return el(cls === 'opt-text' ? 'span' : 'p', cls, text);
  const box = el(cls === 'opt-text' ? 'span' : 'p', cls + ' proverb');
  const ar = el('span', 'prov-ar', parts.ar); ar.setAttribute('dir', 'rtl'); ar.setAttribute('lang', 'ar');
  const en = el('span', 'prov-en', parts.en); en.setAttribute('lang', 'en');
  box.append(ar, en);
  return box;
}

function topBar(stage: Stage | 'result' | 'archive'): HTMLElement {
  const bar = el('header', 'topbar');
  const logo = el('div', 'logo');
  logo.innerHTML = `<span class="logo-gavel">${ico('scales', 22)}</span><span>Daily <b>Verdict</b></span>`;
  bar.append(logo);
  const help = el('button', 'help-btn', '?');
  help.setAttribute('aria-label', 'How to play');
  help.addEventListener('click', () => showTour());
  bar.append(help);
  const mute = el('button', 'help-btn', isMuted() ? '\u{1F507}' : '\u{1F50A}');
  const paintMute = (): void => { mute.textContent = isMuted() ? '\u{1F507}' : '\u{1F50A}'; mute.setAttribute('aria-label', isMuted() ? 'Sound is off. Turn on' : 'Sound is on. Turn off'); mute.setAttribute('aria-pressed', String(!isMuted())); };
  paintMute();
  mute.addEventListener('click', () => { unlock(); setMuted(!isMuted()); paintMute(); if (!isMuted()) play('flip'); });
  bar.append(mute);
  const idx = STAGES.indexOf(stage as Stage);
  if (idx >= 0) {
    const dots = el('ol', 'steps');
    dots.setAttribute('aria-label', `Step ${idx + 1} of 5: ${STAGE_NAMES[idx]}`);
    STAGES.forEach((s, i) => {
      const li = el('li', i < idx ? 'done' : i === idx ? 'now' : '');
      li.textContent = String(i + 1);
      li.title = STAGE_NAMES[i] ?? s;
      dots.append(li);
    });
    bar.append(dots);
  }
  return bar;
}

function go(stage: Stage): void { st.stage = stage; render(); window.scrollTo({ top: 0 }); }

function bigButton(label: string, onClick: () => void, cls = 'cta'): HTMLButtonElement {
  const b = el('button', cls, label);
  b.addEventListener('click', onClick);
  return b;
}

function speech(text: string, mood: Mood): HTMLElement {
  const row = el('div', 'judge-row');
  row.append(judge(mood, 92));
  const bub = el('div', 'bubble');
  bub.append(el('p', null, text));
  row.append(bub);
  return row;
}

// ----- opening animation -----
function openingSeen(): boolean {
  if (PARAMS.has('skipopen')) return true;
  try { return sessionStorage.getItem('dv_open') === '1' || localStorage.getItem('dv_open') === '1'; } catch { return false; }
}
function markOpeningSeen(): void {
  try { sessionStorage.setItem('dv_open', '1'); localStorage.setItem('dv_open', '1'); } catch { /* storage blocked */ }
}
function renderOpening(): void {
  const cd = st.caseData!;
  const scene = el('div', 'opening');
  scene.innerHTML = `
    <div class="door door-l"><i></i></div><div class="door door-r"><i></i></div>
    <div class="file"><div class="file-tab">CASE FILE</div><div class="file-body"><small>Today's case</small><strong>${cd.title.replace(/</g, '&lt;')}</strong></div></div>
    <div class="open-gavel">${gavelSvg()}</div>
    <div class="open-title">Daily <b>Verdict</b></div>`;
  const skip = el('button', 'skip', 'Skip');
  const done = () => { markOpeningSeen(); go('case'); };
  skip.addEventListener('click', done);
  scene.append(skip);
  root.append(scene);
  if (REDUCED) { setTimeout(done, 400); return; }
  setTimeout(() => { if (st.stage === 'open') play('gavel'); }, 2760);
  setTimeout(() => { if (st.stage === 'open') done(); }, 3300);
}

// ----- stages -----
function stageCase(): void {
  const cd = st.caseData!;
  root.append(topBar('case'));
  const hero = el('section', 'hero');
  hero.append(el('span', 'tag', cd.date));
  hero.append(el('h1', null, cd.title));
  const pill = el('div', 'diff');
  pill.textContent = 'Difficulty ' + '★'.repeat(cd.difficulty) + '☆'.repeat(3 - cd.difficulty);
  hero.append(pill);
  root.append(hero);
  root.append(speech('Order in the court! Here is today\'s case.', 'think'));
  root.append(el('p', 'task-line', 'Your task: find the saying that fits the clues. Flip the evidence cards, then pick one of four.'));
  const scen = el('div', 'paper');
  scen.append(el('p', null, cd.scenario));
  root.append(scen);
  root.append(bigButton('Look at the evidence', () => go('evidence')));
  renderFooter();
  if (!tourSeen()) setTimeout(() => showTour(), 250);
}

function stageEvidence(): void {
  const cd = st.caseData!;
  root.append(topBar('evidence'));
  root.append(el('h2', 'stage-title', 'Evidence'));
  root.append(el('p', 'muted center', 'Tap each card to flip it.'));
  const grid = el('div', 'ev-grid');
  const next = bigButton('Choose a saying', () => go('pick'));
  cd.evidence.forEach((ev, i) => {
    const card = el('div', 'flip' + (st.seen.has(i) ? ' flipped' : ''));
    card.setAttribute('role', 'button'); card.tabIndex = 0;
    card.setAttribute('aria-pressed', st.seen.has(i) ? 'true' : 'false');
    card.setAttribute('aria-label', `Evidence: ${ev.title}`);
    const front = el('span', 'face front');
    front.append((() => { const ic = el('span', 'ev-icon'); ic.innerHTML = ico(evIcon(ev.title, i), 56); return ic; })(), el('strong', null, ev.title), el('small', null, 'Tap to flip'));
    const back = el('span', 'face back');
    back.append(el('strong', null, ev.title), el('span', null, ev.text));
    const inner = el('div', 'flip-in'); inner.append(front, back); card.append(inner);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); } });
    card.style.setProperty('--d', `${i * 90}ms`);
    card.addEventListener('click', () => {
      card.classList.toggle('flipped');
      play('flip');
      st.seen.add(i);
      card.setAttribute('aria-pressed', 'true');
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* ignore */ } }
    });
    grid.append(card);
  });
  root.append(grid);
  root.append(next);
}

const OPT_ICONS = ['🅰️', '🅱️', '🅾️', '🆎'];
function stagePick(): void {
  const cd = st.caseData!;
  root.append(topBar('pick'));
  root.append(el('h2', 'stage-title', 'Which saying fits?'));
  root.append(el('p', 'muted center', 'Pick the one proverb that matches the clues.'));
  const list = el('div', 'opts');
  const go2 = bigButton('Next: why?', () => go('reason'));
  go2.disabled = st.selected === null;
  cd.options.forEach((o, i) => {
    const b = el('button', `opt opt-${i % 4}`);
    b.setAttribute('aria-pressed', st.selected === o.id ? 'true' : 'false');
    const badge = el('span', 'opt-badge', String.fromCharCode(65 + i));
    const body = el('span', 'opt-body');
    body.append(proverbText(o.text));
    const note = monthNote(o.origin);
    if (note) body.append(el('small', null, note));
    b.append(badge, body);
    b.addEventListener('click', () => {
      st.selected = o.id;
      play('weightClink');
      list.querySelectorAll('.opt').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      go2.disabled = false;
    });
    list.append(b);
  });
  void OPT_ICONS;
  root.append(list, go2);
  root.append(bigButton('Back to evidence', () => go('evidence'), 'ghost'));
}

function stageReason(): void {
  root.append(topBar('reason'));
  root.append(el('h2', 'stage-title', 'Why that one?'));
  root.append(el('p', 'muted center', 'Optional. It helps show how the community thinks.'));
  const chips = el('div', 'reasons');
  (Object.keys(REASONING_LABELS) as Reasoning[]).forEach((r) => {
    const ch = el('button', 'reason');
    const ri = el('span', 'r-icon'); ri.innerHTML = ico(REASON_ICONS[r], 28); ch.append(ri, el('span', null, REASONING_LABELS[r]));
    ch.setAttribute('aria-pressed', st.reasoning === r ? 'true' : 'false');
    ch.addEventListener('click', () => {
      st.reasoning = st.reasoning === r ? null : r;
      chips.querySelectorAll('.reason').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      if (st.reasoning) ch.setAttribute('aria-pressed', 'true');
    });
    chips.append(ch);
  });
  root.append(chips);
  root.append(bigButton('Go to the bench', () => go('verdict')));
  root.append(bigButton('Back', () => go('pick'), 'ghost'));
}

function stageVerdict(): void {
  const cd = st.caseData!;
  root.append(topBar('verdict'));
  root.append(el('h2', 'stage-title', 'Your verdict'));
  const mine = cd.options.find((o) => o.id === st.selected);
  const paper = el('div', 'paper seal');
  paper.append(el('small', 'muted', 'You say:'), proverbText(mine?.text ?? '', 'big'), el('small', 'muted', mine?.origin ?? ''));
  root.append(judge('think', 110), paper);
  const go1 = bigButton('Deliver the verdict!', async () => {
    go1.disabled = true;
    go1.textContent = 'The court is deciding...';
    const res = await api<AnswerResponse>('/api/answer', {
      method: 'POST',
      body: JSON.stringify({ caseId: cd.id, choice: st.selected, reasoning: st.reasoning ?? undefined }),
    });
    if (res.status === 'ok') {
      st.answered = true;
      st.results = res.results;
      await celebrate(res.results.correct);
      render();
    } else { st.error = res.message; render(); }
  }, 'cta big-cta');
  root.append(go1);
  root.append(bigButton('Back', () => go('reason'), 'ghost'));
}

function celebrate(correct: boolean): Promise<void> {
  if (REDUCED) { play('gavel'); setTimeout(() => play(correct ? 'revelation' : 'balanceCreak'), 250); return Promise.resolve(); }
  return new Promise((resolve) => {
    const ov = el('div', 'slam ' + (correct ? 'win' : 'lose'));
    ov.setAttribute('aria-live', 'polite');
    ov.innerHTML = `<div class="slam-gavel">${gavelSvg()}</div>${correct ? '<div class="flash"></div>' : ''}<div class="slam-msg"><div class="slam-stamp">${correct ? 'SPOT ON!' : 'NOT THIS TIME'}</div>${correct ? '' : '<p class="slam-kind">Good try. The record will show you why.</p>'}</div>`;
    const colors = correct ? ['#f2b431', '#16a37f', '#4cc3e8', '#ff6b6b', '#a78bfa', '#fff3d6'] : ['#9db4d6', '#c9d6ea', '#7d93b8'];
    const n = correct ? 46 : 10;
    for (let i = 0; i < n; i++) {
      const p = el('i', correct ? 'confetti' : 'drop');
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length] ?? '#fff';
      p.style.animationDelay = `${0.7 + Math.random() * 0.5}s`;
      p.style.animationDuration = `${1.4 + Math.random() * 1.2}s`;
      ov.append(p);
    }
    const reactor = el('div', 'slam-hoot'); reactor.append(judge(correct ? 'happy' : 'sad', 120)); ov.append(reactor);
    document.body.append(ov);
    setTimeout(() => play('gavel'), 545);
    setTimeout(() => play(correct ? 'revelation' : 'balanceCreak'), 800);
    if (correct) { setTimeout(() => document.body.classList.add('shake'), 545); setTimeout(() => document.body.classList.remove('shake'), 1000); }
    if (navigator.vibrate) { try { navigator.vibrate(correct ? [40, 40, 80] : [40]); } catch { /* ignore */ } }
    setTimeout(() => { ov.remove(); resolve(); }, 2600);
  });
}

function bar(label: string, pct: number, isAnswer: boolean, mine = false): HTMLElement {
  const row = el('div', 'bar-row');
  row.append(el('span', 'bar-label', label + (mine ? '  ← you' : '')));
  const track = el('div', 'bar-track');
  const fill = el('div', 'bar-fill' + (isAnswer ? ' answer' : ''));
  fill.style.width = '0%';
  track.append(fill);
  row.append(track, el('span', 'bar-pct', `${Math.round(pct)}%`));
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${Math.max(2, Math.round(pct))}%`; }));
  return row;
}

function renderResults(res: ResultsPayload, cd: PublicCase): void {
  root.append(topBar('result'));
  const hero = el('section', 'result-hero ' + (res.correct ? 'win' : 'lose'));
  hero.append(judge(res.correct ? 'happy' : 'sad', 130));
  hero.append(el('div', 'stamp ' + (res.correct ? 'good' : 'bad'), res.correct ? 'Spot on!' : 'Not this time'));
  hero.append(el('p', 'hero-sub', res.correct ? 'The court agrees with you.' : 'Good try. Here is what the record says.'));
  root.append(hero);

  const mine = cd.options.find((o) => o.id === res.choice);
  const right = cd.options.find((o) => o.id === res.answer);
  const cmp = el('div', 'cmp');
  const a = el('div', 'paper'); a.append(el('small', 'muted', 'Your verdict'), el('p', 'big', mine?.text ?? ''));
  const b = el('div', 'paper gold'); b.append(el('small', 'muted', 'Court record'), proverbText(right?.text ?? '', 'big'), el('small', 'muted', right?.origin ?? ''));
  cmp.append(a, b);
  root.append(cmp);

  root.append(el('h2', 'stage-title', 'Why'));
  const ex = el('div', 'paper');
  ex.append(el('p', null, res.explanation));
  res.sources.forEach((s) => ex.append(el('p', 'src', `Source: ${s}`)));
  root.append(ex);

  root.append(el('h2', 'stage-title', 'What the community said'));
  const early = res.totalVotes < 20;
  root.append(el('p', 'muted center',
    early
      ? `Only ${res.totalVotes} verdict${res.totalVotes === 1 ? '' : 's'} so far, so these bars are early and can swing a lot. The sourced court record above is the answer.`
      : `${res.totalVotes} verdicts. The popular answer is a preference, not proof. The court record above is the sourced one.`));
  const total = Math.max(1, res.totalVotes);
  cd.options.forEach((o) => {
    const n = res.distribution[o.id] ?? 0;
    root.append(bar(o.text, (100 * n) / total, o.id === res.answer, o.id === res.choice));
  });
  if (Object.keys(res.reasons).length > 0) {
    root.append(el('h2', 'stage-title', 'How people reasoned'));
    const rTotal = Object.values(res.reasons).reduce((x, y) => x + y, 0) || 1;
    (Object.keys(REASONING_LABELS) as Reasoning[]).forEach((r) => {
      const n = res.reasons[r] ?? 0;
      if (n > 0) root.append(bar(REASONING_LABELS[r], (100 * n) / rTotal, false));
    });
  }

  const stats = el('div', 'stats');
  const s1 = el('div', 'stat'); s1.append((() => { const f = el('span', 'flame'); f.innerHTML = ico('flame', 30); return f; })(), el('b', null, `${res.streak}`), el('small', null, res.streak === 1 ? 'day streak' : 'day streak'));
  const s2 = el('div', 'stat'); const cdEl = el('b', 'count'); cdEl.id = 'countdown';
  s2.append((() => { const f = el('span', 'flame'); f.innerHTML = ico('hourglass', 30); return f; })(), cdEl, el('small', null, 'until the next case'));
  stats.append(s1, s2);
  root.append(stats);

  const share = bigButton('Share (no spoilers)', async () => {
    const text = `I delivered my verdict in today's Daily Verdict courtroom. Streak: ${res.streak}. Same case for everyone today. What is your call?`;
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
  const f = el('div', 'foot');
  const arch = el('button', 'ghost', 'Previous cases');
  arch.addEventListener('click', () => { st.view = 'archive'; render(); });
  const mys = el('button', 'cta mys-btn', 'Court of Mysteries: new case');
  mys.addEventListener('click', launchMystery);
  f.append(mys, arch);
  root.append(f);
}

async function renderArchive(): Promise<void> {
  root.append(topBar('archive'));
  root.append(el('h2', 'stage-title', 'Case archive'));
  root.append(el('p', 'muted center', 'Past cases. Titles only, no spoilers until you open one.'));
  const res = await api<ArchiveResponse>('/api/archive');
  if (res.status !== 'ok') { root.append(el('p', null, res.message)); return; }
  if (res.entries.length === 0) root.append(el('p', 'center', 'No past cases yet. The first one lands tomorrow.'));
  res.entries.forEach((e, i) => {
    const b = el('button', `arch opt-${i % 4}`);
    const left = el('span', 'arch-l');
    left.append(el('strong', null, e.title), el('small', null, `${e.region} · ${e.date}`));
    const badge = (() => { const b2 = el('span', 'arch-b' + (e.answered ? (e.correct ? ' ok' : ' no') : ' new')); b2.innerHTML = ico(e.answered ? (e.correct ? 'check' : 'cross') : 'star', 24); return b2; })();
    b.append(left, badge);
    b.addEventListener('click', async () => {
      const rv = await api<RevealResponse>(`/api/reveal/${e.id}`);
      if (rv.status === 'ok') { st.reveal = rv; st.view = 'reveal'; render(); }
      else { st.error = rv.message; render(); }
    });
    root.append(b);
  });
  const back = el('button', 'ghost', 'Back to today');
  back.addEventListener('click', () => { st.view = 'case'; render(); });
  root.append(back);
}

function renderReveal(rv: Extract<RevealResponse, { status: 'ok' }>): void {
  root.append(topBar('archive'));
  const hero = el('section', 'hero');
  hero.append(el('span', 'tag', `${rv.caseData.date} · ${rv.caseData.region}`), el('h1', null, rv.caseData.title));
  root.append(hero);
  const scen = el('div', 'paper'); scen.append(el('p', null, rv.caseData.scenario));
  root.append(scen);
  const right = rv.caseData.options.find((o) => o.id === rv.answer);
  const gold = el('div', 'paper gold'); gold.append(el('small', 'muted', 'The fitting saying'), el('p', 'big', right?.text ?? ''));
  root.append(gold);
  const ex = el('div', 'paper'); ex.append(el('p', null, rv.explanation));
  rv.sources.forEach((s) => ex.append(el('p', 'src', `Source: ${s}`)));
  root.append(ex);
  if (rv.totalVotes > 0) {
    root.append(el('h2', 'stage-title', `How ${rv.totalVotes} player${rv.totalVotes === 1 ? '' : 's'} voted`));
    rv.caseData.options.forEach((o) => {
      const n = rv.distribution[o.id] ?? 0;
      root.append(bar(o.text, (100 * n) / rv.totalVotes, o.id === rv.answer));
    });
  }
  const back = el('button', 'ghost', 'Back to archive');
  back.addEventListener('click', () => { st.view = 'archive'; render(); });
  root.append(back);
}

function launchMystery(): void {
  st.mystery = true;
  root.innerHTML = '';
  const h = { el, ico, judge, root, onExit: () => { st.mystery = false; render(); } };
  if (MOCK && PARAMS.has('peek')) { void openMystery(h, PARAMS.get('peek')!, () => { void openHub(h); }); return; } // local screenshots only
  void openHub(h);
}

function render(): void {
  if (st.mystery) return;
  root.innerHTML = '';
  if (st.error) {
    root.append(topBar('archive'));
    root.append(judge('sad', 110), el('p', 'center', st.error));
    const back = el('button', 'ghost', 'Back');
    back.addEventListener('click', () => { st.error = null; render(); });
    root.append(back);
    return;
  }
  if (st.view === 'archive') { void renderArchive(); return; }
  if (st.view === 'reveal' && st.reveal?.status === 'ok') { renderReveal(st.reveal); return; }
  if (!st.caseData) { root.append(topBar('archive'), judge('think', 120), el('p', 'center', 'Opening the case file...')); return; }
  if (st.answered && st.results) { renderResults(st.results, st.caseData); return; }
  switch (st.stage) {
    case 'open': renderOpening(); break;
    case 'case': stageCase(); break;
    case 'evidence': stageEvidence(); break;
    case 'pick': stagePick(); break;
    case 'reason': stageReason(); break;
    case 'verdict': stageVerdict(); break;
  }
}

async function boot(): Promise<void> {
  render();
  const res = await api<InitResponse>('/api/init');
  if (res.status !== 'ok') { st.error = res.message; render(); return; }
  st.caseData = res.caseData;
  st.username = res.username;
  setTourPlayer(res.username);
  if (res.answered) { st.answered = true; st.results = res.results; }
  else {
    st.totalVotes = res.totalVotes;
    st.stage = openingSeen() ? 'case' : 'open';
  }
  const want = PARAMS.get('stage') as Stage | null;
  if (want && STAGES.includes(want) && !res.answered) { st.stage = want; if (PARAMS.has('pick')) st.selected = PARAMS.get('pick'); }
  render();
  if (PARAMS.has('mystery')) launchMystery();
  if (MOCK && PARAMS.has('slam')) void celebrate(PARAMS.get('slam') === 'win');
}

void boot();
