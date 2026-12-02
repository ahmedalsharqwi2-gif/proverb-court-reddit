/** Court of Mysteries: investigation client. Talks only to /api/mystery/*; holds no answer keys. */
import { ACHIEVEMENTS, achievementProgress } from '../shared/progress';
import { hootImg, portraitImg, portraitsFor, propImg } from './art';
void 0;
import { openShareCard } from './share';
import { openCampaign } from './campaign/campaign';
import { mountFinale } from './finale/finale';
import { mount as mountTimeline } from './puzzles/timeline';
import { mount as mountDocs } from './puzzles/docs';
import { mount as mountMarks } from './puzzles/marks';
import { mount as mountSeals } from './puzzles/seals';
import { mount as mountScale } from './puzzles/scale';
import { mount as mountInn } from './puzzles/inn';
import { mount as mountConfront } from './puzzles/confront';
import { mount as mountBoard } from './puzzles/board';
import './puzzles/puzzles-v3c.css';
import './fx/hoot-motion.css';
import { hootLife, hootMood, hootReact } from './fx/hoot-motion';
import type { HootFeeling } from './fx/hoot-moods';
import { lensMore, lensToggle, lensView } from './lens-model';
import type { LensStage } from './lens-model';
import './puzzles/puzzles-v3.css';
import './puzzles/puzzles-v3b.css';
import { evArtSrc, DISTRICT_BG } from './ev-art';
import './puzzles/puzzles.css';
import { mount as mountDeduction } from './deduction/deduction';
import type { Board } from '../shared/deduction';
import type { Tier } from '../shared/deduction-scoring';
import { openSurvival } from './survival';
import { openDuel } from './duel';
import { play, setMuted, isMuted, setAmbient, ambientOn, unlock, setDistrict } from './audio';
import type {
  AskApi, HubApi, MysteryApi, PuzzleApi, MysteryReveal, MysterySession, NotebookEntry, PublicMystery, Ref, VerdictApi,
} from '../shared/mystery-types';

type H = {
  el: <K extends keyof HTMLElementTagNameMap>(t: K, c?: string | null, x?: string) => HTMLElementTagNameMap[K];
  ico: (n: string, s?: number) => string;
  judge: (m: 'think' | 'happy' | 'sad', s?: number) => HTMLElement;
  root: HTMLElement;
  onExit: () => void;
};

const ART: Record<string, string> = {
  object: '<rect x="30" y="70" width="140" height="90" rx="10" fill="#6b4a2b"/><rect x="40" y="80" width="120" height="70" rx="6" fill="#8a6038"/><rect x="85" y="95" width="30" height="34" rx="5" fill="#d9a441"/><circle cx="100" cy="108" r="5" fill="#3b2412"/><path d="M100 110v12" stroke="#3b2412" stroke-width="4"/><path d="M70 70V50a30 30 0 0 1 60 0v20" fill="none" stroke="#bfc5cc" stroke-width="10" stroke-linecap="round"/>',
  scene: '<rect x="20" y="40" width="160" height="14" rx="3" fill="#7a5632"/><rect x="20" y="100" width="160" height="14" rx="3" fill="#7a5632"/><rect x="20" y="160" width="160" height="14" rx="3" fill="#7a5632"/><rect x="60" y="62" width="76" height="36" rx="4" fill="#e9d9b8" opacity=".55" stroke="#c9b48a" stroke-dasharray="5 4"/><path d="M70 125l-30 25M95 125l-30 25" stroke="#c9b48a" stroke-width="4" stroke-linecap="round"/>',
  receipt: '<path d="M50 20h100v150l-12-8-13 8-12-8-13 8-12-8-13 8-13-8z" fill="#fff3d6" stroke="#d4b87a" stroke-width="3"/><path d="M68 50h64M68 70h64M68 90h40" stroke="#b49a63" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="125" r="18" fill="none" stroke="#9c2b52" stroke-width="4"/><path d="M110 125l7 7 12-14" fill="none" stroke="#9c2b52" stroke-width="4" stroke-linecap="round"/>',
  letter: '<rect x="25" y="45" width="150" height="105" rx="8" fill="#fff3d6" stroke="#d4b87a" stroke-width="3"/><path d="M28 50l72 55 72-55" fill="none" stroke="#d4b87a" stroke-width="3"/><circle cx="100" cy="108" r="14" fill="#9c2b52"/><path d="M100 101v14M93 108h14" stroke="#f2b431" stroke-width="3"/>',
  map: '<rect x="20" y="30" width="160" height="130" rx="8" fill="#ead7a8" stroke="#c9b48a" stroke-width="3"/><path d="M40 140c30-10 20-50 50-55s30 30 70-10" fill="none" stroke="#8a6038" stroke-width="6" stroke-dasharray="2 9" stroke-linecap="round"/><rect x="34" y="128" width="22" height="22" fill="#9c2b52"/><path d="M150 60l12 20h-24z" fill="#2b8fd0"/><path d="M40 60q20-14 40 0" fill="none" stroke="#2b8fd0" stroke-width="5"/>',
  diary: '<rect x="45" y="25" width="110" height="140" rx="8" fill="#7a1f45"/><rect x="55" y="25" width="100" height="140" rx="6" fill="#fff3d6"/><path d="M68 55h64M68 75h64M68 95h64M68 115h40" stroke="#b49a63" stroke-width="5" stroke-linecap="round"/><rect x="45" y="25" width="14" height="140" rx="4" fill="#5a1633"/><circle cx="135" cy="135" r="9" fill="#f2b431"/>',
};
const AVATAR: Record<string, [string, string]> = {
  sabri: ['#7a1f45', '#f2b431'], karim: ['#1f6f8b', '#ffd27a'], nadia: ['#8a4fb5', '#ffe3a0'], umm: ['#c26a1b', '#fff3d6'],
};
const hootSprite = (pose: string, size: number): HTMLElement => { const w = document.createElement('div'); w.className = 'hoot-sprite'; w.innerHTML = hootImg(pose, size); return w; };
const feelIn = (scope: ParentNode, f: HootFeeling): void => { const sp = scope.querySelector<HTMLElement>('.hoot-sprite'); if (sp && hootReact(sp, f)) play('hootChirp'); };
void 0;
export const svgArtLegacy = (kind: string, size = 110) => `<svg viewBox="0 0 200 190" width="${size}" height="${size * 0.95}" aria-hidden="true">${ART[kind] ?? ART.object}</svg>`;

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (await r.json()) as T;
}

export type Api = { get: string; ask: string; inspect: string; verdict: string; perk?: string | null; puzzle?: string; board?: string; hint?: string };
const rankedApi = (id: string): Api => ({ get: `/api/mystery/${id}`, ask: `/api/mystery/${id}/ask`, inspect: `/api/mystery/${id}/inspect`, verdict: `/api/mystery/${id}/verdict` });
const personalApi = (perk: string | null): Api => ({ perk, get: '/api/personal/state', ask: '/api/personal/ask', inspect: '/api/personal/inspect', verdict: '/api/personal/verdict' });

export async function openMystery(h: H, id: string, onBack: () => void, api: Api = rankedApi(id)): Promise<void> {
  const { el, ico, root } = h;
  const res = (await (await fetch(api.get)).json()) as MysteryApi;
  if (res.status !== 'ok') { root.replaceChildren(el('p', 'muted center', res.message)); return; }
  const m: PublicMystery = res.mystery;
  let sess: MysterySession = res.session;
  let reveal: MysteryReveal | undefined = res.reveal;
  let tab: 'people' | 'evidence' | 'notebook' | 'board' = 'people';
  let boardState: { board: Board | null; hintsUsed: number; tier: Tier } | null = null;
  let boardTimer = 0; let boardView: { destroy: () => void } | null = null;
  let who = '';
  const clashes: Array<[Ref, Ref]> = [];
  let pickA: Ref | null = null;
  let verdictId = '', reasonId = '';
  let finalePending = false;
  const support = new Set<Ref>();
  let phase: 'intro' | 'board' | 'verdict' | 'result' = reveal ? 'result' : (sess.notebook.length ? 'board' : 'intro');
  let note = '';
  const portraits = portraitsFor(m.id, m.characters);

  const soundBtn = (): HTMLElement => soundButton(h);
  const head = (title: string): HTMLElement => {
    const b = el('header', 'topbar');
    const back = el('button', 'back-btn', 'Back'); back.type = 'button'; back.addEventListener('click', onBack);
    const t = el('div', 'logo'); t.innerHTML = `<span class="logo-gavel">${ico('scales', 22)}</span><span>${title}</span>`;
    b.append(t, soundBtn(), back); return b;
  };

  const avatar = (cid: string, size = 56): HTMLElement => {
    const [bg, fg] = AVATAR[cid] ?? ['#555', '#fff'];
    const a = el('span', 'avatar'); a.style.width = a.style.height = `${size}px`; a.style.background = bg; a.style.color = fg;
    const pk = portraits[cid]; const who = m.characters.find((x) => x.id === cid);
    if (pk) { a.classList.add('has-portrait'); a.innerHTML = portraitImg(pk, size, who ? `Portrait of ${who.name}` : ''); return a; }
    a.innerHTML = `<svg viewBox="0 0 24 24" width="${size * 0.62}" height="${size * 0.62}" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c0-4.6 3.8-7 8.5-7s8.5 2.4 8.5 7z"/></svg>`;
    return a;
  };

  function dots(): HTMLElement {
    const w = el('div', 'budget'); w.setAttribute('aria-label', `${sess.questionsLeft} of ${m.questionBudget} questions left`);
    for (let i = 0; i < m.questionBudget; i++) w.append(el('span', i < sess.questionsLeft ? 'pip on' : 'pip'));
    const l = el('span', 'budget-l', `${sess.questionsLeft} questions left`); w.append(l); return w;
  }

  function intro(): void {
    root.replaceChildren(head('The Court'));
    const hero = el('section', 'mys-hero');
    hero.append(hootSprite('hoot-welcome', 120));
    const t = el('div', 'mys-title'); t.append(el('small', null, m.subtitle), el('h1', null, m.title));
    hero.append(t);
    if (m.id === 'mystery-001') root.append(hero);
    else { // a varied backdrop per case, picked by id so it never changes between visits; no link to the answer
      const bgs = ['bg-market', 'bg-inn', 'bg-harbor', 'bg-court'];
      let hsh = 0; for (const ch of m.id) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
      const stage = el('section', 'mys-stage case-stage'); const bg = el('div', 'bg'); bg.style.backgroundImage = DISTRICT_BG[m.id] ? `url(art/scene/dist-${DISTRICT_BG[m.id]}.webp)` : `url(art/scene/${bgs[hsh % bgs.length]}.webp)`; bg.style.backgroundPosition = 'center'; stage.append(bg, hero); root.append(stage);
    }
    const card = el('section', 'mys-card'); card.append(el('p', 'fic', m.fiction), el('p', null, m.intro), el('p', 'muted', `Setting: ${m.setting}.`));
    root.append(card);
    const who = el('div', 'cast');
    m.characters.forEach((c) => { const r = el('div', 'cast-row'); r.append(avatar(c.id, 44)); const d = el('div'); d.append(el('strong', null, `${c.name}, ${c.role.toLowerCase()}`), el('small', null, c.blurb)); r.append(d); who.append(r); });
    root.append(who);
    const go = el('button', 'cta', 'Open the case file'); go.addEventListener('click', () => { play('doors'); phase = 'board'; render(); }); root.append(go);
  }

  function nav(): HTMLElement {
    const n = el('nav', 'mys-nav'); n.setAttribute('aria-label', 'Investigation sections');
    const tabs: Array<['people' | 'evidence' | 'notebook' | 'board', string, string]> = [['people', 'People', 'scroll'], ['evidence', 'Evidence', 'search'], ['notebook', `Notebook ${sess.notebook.length}`, 'books']];
    if (api.board) tabs.push(['board', 'Board', 'puzzle']);
    tabs.forEach(([k, label, ic]) => {
      const b = el('button', tab === k ? 'on' : ''); b.innerHTML = `${ico(ic, 20)}<span>${label}</span>`; b.setAttribute('aria-pressed', String(tab === k));
      b.addEventListener('click', async () => {
        tab = k; note = '';
        if (k === 'board' && !boardState && api.board) {
          try { const r = (await (await fetch(api.board)).json()) as { status: string; board: Board | null; hintsUsed: number; tier: Tier }; boardState = r.status === 'ok' ? { board: r.board, hintsUsed: r.hintsUsed, tier: r.tier } : { board: null, hintsUsed: 0, tier: 'standard' }; } catch { boardState = { board: null, hintsUsed: 0, tier: 'standard' }; }
        }
        render();
      }); n.append(b);
    });
    return n;
  }

  function entryCard(e: NotebookEntry, fresh = false): HTMLElement {
    const c = el('article', 'note' + (fresh ? ' fresh' : ''));
    const w = el('div', 'note-who', e.who); c.append(w, el('strong', null, e.label), el('p', null, e.text)); return c;
  }

  function people(): HTMLElement {
    const box = el('div');
    if (!who) {
      box.append(el('p', 'muted center', 'Pick someone to question.'));
      const g = el('div', 'people-grid');
      m.characters.forEach((c) => {
        const b = el('button', 'person'); b.append(avatar(c.id, 78), el('strong', null, c.name), el('small', null, c.role));
        const asked = sess.notebook.filter((n) => n.ref.startsWith('q:') && m.questions.find((q) => 'q:' + q.id === n.ref)?.characterId === c.id).length;
        if (asked) b.append(el('span', 'badge', `${asked} asked`));
        if (api.perk === 'strategist') b.append(el('small', 'perk', `${m.questions.filter((q) => q.characterId === c.id).length - asked} left to ask`));
        b.addEventListener('click', () => { who = c.id; render(); }); g.append(b);
      });
      box.append(g); return box;
    }
    loadScene();
    if (sceneData?.witnesses?.[who]) return encounter(sceneData);
    const c = m.characters.find((x) => x.id === who)!;
    const top = el('div', 'who-top'); top.append(avatar(who, 112)); const d = el('div'); d.append(el('strong', null, c.name), el('small', null, c.role)); top.append(d);
    const bk = el('button', 'link', 'All people'); bk.addEventListener('click', () => { who = ''; render(); }); top.append(bk); box.append(top);
    if (note) box.append(el('p', 'warn', note));
    m.questions.filter((q) => q.characterId === who).forEach((q) => {
      const ref = `q:${q.id}`; const got = sess.notebook.find((n) => n.ref === ref);
      if (got) { const a = el('div', 'qa'); a.append(el('div', 'q', q.text), el('div', 'a', got.text)); box.append(a); return; }
      const b = el('button', 'ask'); b.textContent = q.text; b.disabled = sess.questionsLeft <= 0 || sess.done;
      b.append(el('small', null, sess.questionsLeft > 0 ? 'Costs 1 question' : 'No questions left'));
      b.addEventListener('click', async () => {
        b.disabled = true;
        const r = await post<AskApi>(api.ask, { id: q.id });
        if (r.status === 'ok') { sess = r.session; play('paper'); if (sess.questionsLeft === 1) feelIn(root, 'concern'); } else { note = r.message; }
        render();
      });
      box.append(b);
    });
    return box;
  }

  let sceneMode = true;
  let vstep = 1;
  type SceneData = { background: string; alt: string; spots: Array<{ id: string; x: number; y: number; sprite?: string }>; witnesses?: Record<string, string> };
  let sceneData: SceneData | null | undefined;
  const loadScene = (): void => { if (sceneData !== undefined) return; sceneData = null; void fetch(`art/scenes/${m.id}.json`).then((r) => (r.ok ? r.json() : null)).then((sc: SceneData | null) => { sceneData = sc; if (sc?.witnesses && who) render(); }).catch(() => { /* grid fallback */ }); };
  let presenting: '' | 'pick' | { ev: Ref } = '';
  const sprites: Record<string, string> = {};
  const artFor = (id: string, title: string, kind: string, size: number, glance = ''): string => (sprites[id] ?? evArtSrc(id)) ? `<img class="prop-img" src="${sprites[id] ?? evArtSrc(id)}" alt="" width="${size}" height="${size}" decoding="async">` : propImg(title, kind, size, '', glance);
  function encounter(sc: SceneData): HTMLElement {
    const c = m.characters.find((x) => x.id === who)!; const base = sc.witnesses![who]!;
    const mine = m.questions.filter((q) => q.characterId === who);
    const answered = mine.map((q) => sess.notebook.find((n) => n.ref === `q:${q.id}`)).filter((x): x is NotebookEntry => !!x);
    const last = answered[answered.length - 1];
    const box = el('div', 'enc');
    const stage = el('div', 'enc-stage'); const bg = new Image(); bg.src = sc.background; bg.alt = ''; bg.className = 'enc-bg'; stage.append(bg);
    const pose = last ? 'thoughtful' : 'neutral';
    const ch = new Image(); ch.src = `art/witness/${base}_${pose}.webp`; ch.alt = `${c.name}, ${c.role}`; ch.className = 'enc-char'; stage.append(ch);
    const name = el('div', 'enc-name'); name.append(el('strong', null, c.name), el('small', null, c.role)); stage.append(name);
    const bk = el('button', 'enc-back', 'All people'); bk.addEventListener('click', () => { who = ''; presenting = ''; render(); }); stage.append(bk);
    box.append(stage);
    const say = el('div', 'enc-say'); say.setAttribute('aria-live', 'polite');
    say.append(el('p', null, note ? note : last ? last.text : c.blurb)); box.append(say);
    if (presenting === 'pick') {
      const pk = el('section', 'enc-ask'); pk.append(el('strong', null, 'Present which evidence?'));
      const ev = sess.notebook.filter((n) => n.ref.startsWith('e:'));
      if (!ev.length) pk.append(el('p', 'muted', 'Find something in the room first.'));
      ev.forEach((n) => { const b = el('button', 'ask', n.label); b.addEventListener('click', () => { presenting = { ev: n.ref }; render(); }); pk.append(b); });
      const x = el('button', 'link', 'Cancel'); x.addEventListener('click', () => { presenting = ''; render(); }); pk.append(x); box.append(pk); return box;
    }
    if (presenting && typeof presenting === 'object') {
      const evRef = presenting.ev; const pk = el('section', 'enc-ask'); pk.append(el('strong', null, `Which of ${c.name}'s statements might clash with "${labelOf(evRef)}"?`));
      if (!answered.length) pk.append(el('p', 'muted', 'Ask a question first.'));
      answered.forEach((n) => { const b = el('button', 'ask', n.text.length > 90 ? n.text.slice(0, 88) + '...' : n.text); b.addEventListener('click', () => {
        if (clashes.some((p) => p.includes(evRef) && p.includes(n.ref))) note = 'Already on your list of possible clashes.';
        else if (clashes.length >= m.maxContradictions) note = `You can cite at most ${m.maxContradictions} clashes. Remove one in the notebook first.`;
        else { clashes.push([evRef, n.ref]); note = `${c.name} listens and says nothing. You note it down as a possible clash. It is only judged when you deliver your verdict.`; }
        presenting = ''; render(); }); pk.append(b); });
      const x = el('button', 'link', 'Cancel'); x.addEventListener('click', () => { presenting = ''; render(); }); pk.append(x); box.append(pk); return box;
    }
    const qs = el('section', 'enc-ask');
    mine.forEach((q) => {
      if (answered.some((n) => n.ref === `q:${q.id}`)) return;
      const b = el('button', 'ask', q.text); b.disabled = sess.questionsLeft <= 0 || sess.done; b.append(el('small', null, sess.questionsLeft > 0 ? 'Costs 1 question' : 'No questions left'));
      b.addEventListener('click', async () => { b.disabled = true; note = ''; const r = await post<AskApi>(api.ask, { id: q.id }); if (r.status === 'ok') { sess = r.session; play('paper'); if (sess.questionsLeft === 1) feelIn(root, 'concern'); } else note = r.message; render(); });
      qs.append(b);
    });
    if (!qs.children.length) qs.append(el('p', 'muted', `You have asked ${c.name} everything.`));
    const pr = el('button', 'present', 'Present evidence'); pr.addEventListener('click', () => { note = ''; presenting = 'pick'; render(); }); qs.append(pr);
    box.append(qs); return box;
  }


  function sceneView(box: HTMLElement): void {
    const stage = el('div', 'scene-stage'); box.append(stage);
    void fetch(`art/scenes/${m.id}.json`).then((r) => (r.ok ? r.json() : null)).then((sc: { background: string; alt: string; spots: Array<{ id: string; x: number; y: number; sprite?: string }> } | null) => {
      if (!sc) { sceneMode = false; render(); return; }
      const img = new Image(); img.src = sc.background; img.alt = sc.alt; img.className = 'scene-bg'; stage.append(img);
      const found = (id: string) => sess.notebook.some((n) => n.ref === `e:${id}`);
      sc.spots.forEach((sp) => { if (sp.sprite) sprites[sp.id] = sp.sprite; });
      sc.spots.forEach((sp) => {
        const e = m.evidence.find((x) => x.id === sp.id); if (!e) return;
        const b = el('button', 'hot' + (found(e.id) ? ' seen' : '')); b.style.left = `${sp.x}%`; b.style.top = `${sp.y}%`; b.dataset.id = e.id;
        b.setAttribute('aria-label', `${e.title}. ${found(e.id) ? 'Inspected' : e.glance}`);
        b.innerHTML = `<span class="hot-ring"></span><span class="hot-art">${artFor(e.id, e.title, e.kind, 30, e.glance)}</span>`;
        b.addEventListener('click', async () => {
          let entry = sess.notebook.find((n) => n.ref === `e:${e.id}`);
          if (!entry) { const r = await post<AskApi>(api.inspect, { id: e.id }); if (r.status === 'ok') { sess = r.session; entry = r.entry; play('evidenceFound'); } }
          if (entry) { play('flip'); zoom(e.kind, e.title, entry, e.id); }
        });
        stage.append(b);
      });
      const left = sc.spots.filter((sp) => !found(sp.id)).length;
      const hint = el('button', 'hint-btn'); hint.append(hootSprite('hoot-hint', 34), el('span', null, left ? `Hint (${left} left)` : 'All objects found')); hint.disabled = !left;
      hint.addEventListener('click', () => { const nx = sc.spots.find((sp) => !found(sp.id)); const t = nx && stage.querySelector(`.hot[data-id="${nx.id}"]`); if (t) { t.classList.add('pulse'); setTimeout(() => t.classList.remove('pulse'), 2400); } });
      stage.append(hint);
    });
  }

  function evidence(): HTMLElement {
    const box = el('div');
    if (sceneMode) {
      const tg = el('button', 'link', 'Show as a list'); tg.addEventListener('click', () => { sceneMode = false; render(); });
      box.append(tg); sceneView(box); puzzleCards(box); return box;
    }
    const back = el('button', 'link', 'Back to the room'); back.addEventListener('click', () => { sceneMode = true; render(); });
    listView(box, back); puzzleCards(box); return box;
  }

  /** Interactive puzzles for this case (server-checked). Solving one adds its finding to the notebook. */
  function puzzleCards(box: HTMLElement): void {
    const list = m.puzzles ?? []; if (!list.length || !api.puzzle) return;
    const sec = el('section', 'pz-cards'); sec.append(el('h3', null, 'Work it out'));
    list.forEach((pz) => {
      const done = sess.puzzles?.[pz.id] === true;
      const need = pz.requiresEvidence.filter((id) => !sess.inspected.includes(id));
      const b = el('button', 'obj puzzle' + (done ? ' seen' : '')); b.setAttribute('aria-label', `${pz.title}. ${done ? 'Solved' : need.length ? 'Inspect more evidence first' : 'Ready'}`);
      const art = el('span', 'obj-art'); art.textContent = done ? '\u2713' : '\u29D6'; art.setAttribute('aria-hidden', 'true');
      const small = el('small', null, done ? 'Solved. Tap to read the finding' : need.length ? `Inspect ${need.length} more record${need.length > 1 ? 's' : ''} first` : 'Tap to begin'); b.append(art, el('strong', null, pz.title), small);
      b.addEventListener('click', () => {
        if (done) { const ent = sess.notebook.find((n) => n.ref === `e:${pz.finding}`); const ev = m.evidence.find((x) => x.id === pz.finding); if (ent && ev) zoom(ev.kind, ev.title, ent, ev.id); return; }
        if (need.length) { small.textContent = `Inspect first: ${need.map((id) => m.evidence.find((x) => x.id === id)?.title ?? id).join(', ')}`; return; }
        openPuzzle(pz);
      });
      sec.append(b);
    });
    box.append(sec);
  }

  async function openPuzzle(pz: NonNullable<PublicMystery['puzzles']>[number]): Promise<void> {
    if (pz.kind !== 'timeline') { // the server only sends the puzzle's content after its evidence is inspected (and refreshes it as you find more)
      try { const fresh = (await (await fetch(api.get)).json()) as MysteryApi; if (fresh.status === 'ok') { sess = fresh.session; const np = fresh.mystery.puzzles?.find((x) => x.id === pz.id); if (np) { pz = np; if (fresh.mystery.puzzles) m.puzzles = fresh.mystery.puzzles; } } } catch { /* use what we have */ }
      if (!pz.spec) return;
    }
    // One puzzle modal at a time: drop any stale puzzle overlay before opening a new one.
    document.querySelectorAll('.overlay.ov-pz').forEach((o) => o.remove());
    const ov = el('div', 'overlay ov-pz'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', pz.title);
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { ov.remove(); render(); } });
    const card = el('div', 'zoom pz-modal');
    // The balance, inn and confrontation puzzles draw their own titled head with the instructions;
    // printing the modal header on top of those repeats the same text (and title) word for word.
    if (!['scale', 'inn', 'confront'].includes(pz.kind)) card.append(el('h3', null, pz.title), el('p', 'muted', pz.prompt));
    const host = el('div'); card.append(host);
    card.append(hootSprite('hoot-notebook', 40));
    const close = el('button', 'ghost', 'Close'); close.addEventListener('click', () => { ov.remove(); render(); }); card.append(close);
    let fails = 0;
    const submit = async (answer: unknown) => {
      const r = await post<PuzzleApi>(`${api.puzzle}/${pz.id}`, { answer });
      if (r.status === 'ok' && !r.solved && pz.kind !== 'scale') { fails += 1; if (fails >= 2) feelIn(card, 'concern'); }
      if (r.status !== 'ok') return { correct: false, message: r.message };
      sess = r.session;
      if (r.solved && r.card && !m.evidence.some((x) => x.id === r.card!.id)) m.evidence.push(r.card as PublicMystery['evidence'][number]);
      if (r.solved) {
        if (fails > 0) feelIn(card, 'relief');
        play('achievement');
        const see = el('button', 'cta', 'See what it shows'); see.addEventListener('click', () => { ov.remove(); render(); if (r.entry && r.card) zoom(r.card.kind, r.card.title, r.entry, r.card.id); });
        card.insertBefore(see, close);
      }
      return { correct: r.solved, message: r.message, detail: r.detail };
    };
    if (pz.kind === 'board') mountBoard(host, pz.spec as never, submit as never);
    else if (pz.kind === 'scale') mountScale(host, pz.spec as never, submit as never);
    else if (pz.kind === 'inn') mountInn(host, pz.spec as never, submit as never);
    else if (pz.kind === 'confront') mountConfront(host, pz.spec as never, submit as never);
    else if (pz.kind === 'docs') mountDocs(host, pz.spec as never, submit as never);
    else if (pz.kind === 'marks') mountMarks(host, pz.spec as never, submit as never);
    else if (pz.kind === 'seals') mountSeals(host, pz.spec as never, submit as never);
    else mountTimeline(host, { id: pz.id, purpose: '', hints: pz.hints, events: pz.events ?? [] }, submit as never);
    ov.append(card); root.append(ov);
  }

  function listView(box: HTMLElement, back?: HTMLElement): HTMLElement {
    box.append(el('p', 'muted center', 'Inspecting evidence is free. Tap an object.')); if (back) box.append(back);
    const g = el('div', 'obj-grid');
    m.evidence.forEach((e) => {
      const got = sess.notebook.find((n) => n.ref === `e:${e.id}`);
      const b = el('button', 'obj' + (got ? ' seen' : '')); const art = el('span', 'obj-art'); art.innerHTML = artFor(e.id, e.title, e.kind, 96, e.glance);
      b.append(art, el('strong', null, e.title), el('small', null, got ? 'Inspected' : e.glance));
      b.addEventListener('click', async () => {
        let entry = got;
        if (!entry) { const r = await post<AskApi>(api.inspect, { id: e.id }); if (r.status === 'ok') { sess = r.session; entry = r.entry; play('evidenceFound'); } }
        if (entry) { play('flip'); zoom(e.kind, e.title, entry, e.id); }
      });
      g.append(b);
    });
    box.append(g); return box;
  }

  function zoom(kind: string, title: string, entry: NotebookEntry, id = ''): void {
    // One record dialog at a time: drop any stale record dialog before opening a new one.
    document.querySelectorAll('.overlay.ov-zoom').forEach((o) => o.remove());
    const ov = el('div', 'overlay ov-zoom'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { ov.remove(); render(); } });
    const card = el('div', 'zoom'); const art = el('div', 'zoom-art'); art.innerHTML = id ? artFor(id, title, kind, 180) : propImg(title, kind, 180, title);
    const close = el('button', 'cta', 'Add to notebook'); close.addEventListener('click', () => { ov.remove(); render(); });
    card.append(art, el('h3', null, title), el('p', null, entry.text), close); ov.append(card); document.body.append(ov); close.focus();
  }

  function notebook(): HTMLElement {
    const box = el('div');
    if (!sess.notebook.length) { box.append(el('p', 'muted center', 'Nothing yet. Question someone or inspect an object.')); return box; }
    if (api.perk === 'investigator') { const by: Record<string, number> = {}; sess.notebook.forEach((e) => { by[e.who] = (by[e.who] ?? 0) + 1; }); box.append(el('p', 'perk', 'Investigator: ' + Object.entries(by).map(([k, v]) => `${k} ${v}`).join('  |  '))); }
    box.append(el('p', 'muted center', 'Spot a clash? Tap two entries that cannot both be true, then add the pair. You may cite up to two.'));
    const desk = el('div', 'desk'); const grid = el('div', 'desk-grid'); desk.append(grid);
    const svgNS = 'http://www.w3.org/2000/svg'; const strings = document.createElementNS(svgNS, 'svg'); strings.setAttribute('class', 'desk-strings'); strings.setAttribute('aria-hidden', 'true'); desk.append(strings);
    sess.notebook.forEach((e, i) => {
      const c = entryCard(e); const sel = pickA === e.ref || clashes.some((p) => p.includes(e.ref));
      const b = el('button', 'note-pick pin' + (sel ? ' sel' : '')); b.dataset.ref = e.ref; b.style.setProperty('--tilt', `${((i * 37) % 7) - 3}deg`); b.append(c);
      b.setAttribute('aria-pressed', String(sel)); b.setAttribute('aria-label', `${e.who}: ${e.label}`); if (sel) c.prepend(el('span', 'badge', pickA === e.ref ? 'Picked' : 'In a clash'));
      b.addEventListener('click', () => {
        if (pickA === null) pickA = e.ref;
        else if (pickA === e.ref) pickA = null;
        else if (clashes.length < m.maxContradictions && !clashes.some((p) => p.includes(pickA!) && p.includes(e.ref))) { clashes.push([pickA, e.ref]); pickA = null; play('paper'); }
        else { note = `You can cite at most ${m.maxContradictions} clashes.`; pickA = null; }
        render();
      });
      grid.append(b);
    });
    box.append(desk);
    const drawStrings = (): void => {
      const r = desk.getBoundingClientRect(); strings.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); strings.setAttribute('width', String(r.width)); strings.setAttribute('height', String(r.height));
      const pt = (ref: Ref): [number, number] | null => { const n = grid.querySelector(`[data-ref="${ref}"]`) as HTMLElement | null; if (!n) return null; const q = n.getBoundingClientRect(); return [q.left - r.left + q.width / 2, q.top - r.top + 10]; };
      clashes.forEach(([x, y]) => { const A = pt(x), B = pt(y); if (!A || !B) return; const l = document.createElementNS(svgNS, 'path'); const midY = Math.max(A[1], B[1]) + 26; l.setAttribute('d', `M${A[0]} ${A[1]} Q${(A[0] + B[0]) / 2} ${midY} ${B[0]} ${B[1]}`); l.setAttribute('class', 'string'); strings.append(l); });
    };
    requestAnimationFrame(() => requestAnimationFrame(drawStrings));
    if (clashes.length) {
      const l = el('div', 'clash-list'); l.append(el('strong', null, `Clashes you will cite (${clashes.length}/${m.maxContradictions})`));
      clashes.forEach((p, i) => { const r = el('div', 'clash'); r.append(el('span', null, `${labelOf(p[0])}  vs  ${labelOf(p[1])}`)); const x = el('button', 'link', 'Remove'); x.addEventListener('click', () => { clashes.splice(i, 1); render(); }); r.append(x); l.append(r); });
      box.append(l);
    }
    return box;
  }
  const labelOf = (r: Ref) => { const e = sess.notebook.find((n) => n.ref === r); return e ? `${e.who}: ${e.label}` : r; };

  let stopHootLife: () => void = () => undefined;
  /** On-request wisdom lens, in two steps: the kind of trick to watch for, then how to use the proverb's meaning
   *  on a reasoning step. Not evidence, never scored. */
  let lensStage: LensStage = 0;
  function lensBox(guide: HTMLElement): void {
    const v = lensView(m.lens, lensStage);
    if (!v) return;
    const b = el('button', 'ghost lens-btn', v.toggleLabel); b.setAttribute('aria-expanded', String(v.expanded)); b.setAttribute('aria-controls', 'lens-card');
    b.addEventListener('click', () => { lensStage = lensToggle(lensStage); render(); });
    guide.append(b);
    if (v.card) {
      const p = el('div', 'lens-card'); p.id = 'lens-card'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', 'Wisdom lens');
      p.append(el('strong', null, v.card.heading), el('p', null, v.card.text));
      if (v.card.step) { const st = el('div', 'lens-step'); st.append(el('strong', null, v.card.stepHeading), el('p', null, v.card.step)); p.append(st); }
      if (v.moreLabel) { const mb = el('button', 'ghost lens-more', v.moreLabel); mb.addEventListener('click', () => { lensStage = lensMore(lensStage); render(); }); p.append(mb); }
      p.append(el('small', 'muted', v.card.note)); guide.append(p);
    }
  }

  function boardTab(): HTMLElement {
    const box = el('div', 'ded-host');
    const st = boardState!; const url = api.board!;
    boardView?.destroy();
    boardView = mountDeduction(box, {
      mystery: m, notebook: sess.notebook, tier: st.tier, board: st.board, hintsUsed: st.hintsUsed,
      onChange: (b) => { st.board = b; window.clearTimeout(boardTimer); boardTimer = window.setTimeout(() => { void fetch(url, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ board: b }) }); }, 500); },
      requestHint: async () => {
        if (!api.hint) return { ok: false as const, message: 'Hints are not available here.' };
        try {
          await fetch(url, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ board: st.board }) });
          const r = (await (await fetch(api.hint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json()) as { status: string; hint?: never; message?: string } & Record<string, unknown>;
          if (r.status !== 'ok') return { ok: false as const, message: String(r.message ?? 'No hint right now.') };
          st.hintsUsed = Number(r.hintsUsed); return { ok: true as const, hint: r.hint as never, hintsUsed: st.hintsUsed };
        } catch { return { ok: false as const, message: 'Could not reach the court. Try again.' }; }
      },
      onSubmit: (sub) => {
        verdictId = sub.verdictId; reasonId = sub.reasonId; support.clear(); sub.support.forEach((r) => support.add(r));
        clashes.length = 0; sub.contradictions.forEach((c) => clashes.push(c));
        phase = 'verdict'; vstep = 3; render(); window.scrollTo({ top: 0 });
      },
    });
    return box;
  }

  function board(): void {
    root.replaceChildren(head('Investigation'));
    const top = el('section', 'mys-bar'); top.append(el('strong', null, m.title), dots()); root.append(top);
    const guide = el('div', 'hoot-guide'); const gp = tab === 'people' ? 'hoot-thinking' : tab === 'evidence' ? 'hoot-examine' : 'hoot-notebook';
    guide.append(hootSprite(gp, 64), el('p', null, tab === 'people' ? (who ? 'Listen for what does not fit.' : 'Who will you question first?') : tab === 'evidence' ? 'Objects cannot lie, but they can mislead. Look closely.' : 'Put two entries side by side. Do they clash?')); if (tab !== 'board' && !(tab === 'evidence' && sceneMode) && !(tab === 'people' && who)) { root.append(guide); lensBox(root); const sp = guide.querySelector<HTMLElement>('.hoot-sprite'); if (sp) { stopHootLife(); stopHootLife = hootLife(sp); hootMood(sp, tab === 'notebook' ? 'thinking' : 'idle'); } }
    if (note && tab !== 'people') root.append(el('p', 'warn', note));
    if (tab === 'board' && api.board && boardState) root.append(boardTab()); else root.append(tab === 'people' ? people() : tab === 'evidence' ? evidence() : notebook());
    root.append(nav());
    const go = el('button', 'cta', 'Build my verdict'); go.addEventListener('click', () => { phase = 'verdict'; vstep = 1; render(); window.scrollTo({ top: 0 }); });
    const wrap = el('div', 'foot'); wrap.append(go); root.append(wrap);
  }

  function verdict(): void {
    root.replaceChildren(head('Your verdict'));
    const vg = el('div', 'hoot-guide'); vg.append(hootSprite('hoot-gavel', 72), el('p', null, 'Order in the court. Choose carefully: you may cite up to ' + m.maxSupport + ' supports and ' + m.maxContradictions + ' clashes.')); root.append(vg); if (vstep === 1) feelIn(vg, 'hesitation');
    if (api.perk === 'judge') root.append(el('p', 'perk', 'Judge checklist: 1 a verdict, 2 the reason that explains it, 3 the evidence that supports it, 4 any clash you can prove.'));
    const choice = (title: string, items: Array<{ id: string; text: string }>, cur: string, set: (v: string) => void) => {
      const s = el('section', 'mys-card'); s.append(el('h3', null, title));
      items.forEach((it) => { const b = el('button', 'opt' + (cur === it.id ? ' picked' : '')); b.setAttribute('aria-pressed', String(cur === it.id)); b.innerHTML = `<span class="opt-mark">${cur === it.id ? ico('check', 18) : ''}</span>`; b.append(el('span', 'opt-text', it.text)); b.addEventListener('click', () => { set(it.id); render(); }); s.append(b); });
      root.append(s);
    };
    const prog = el('div', 'vprog'); [1, 2, 3].forEach((n) => prog.append(el('span', 'vdot' + (n === vstep ? ' on' : n < vstep ? ' done' : ''), String(n)))); prog.append(el('small', null, vstep === 1 ? 'Who did it?' : vstep === 2 ? 'What carries your verdict?' : 'Cite your evidence')); root.append(prog);
    if (vstep === 1) choice('Who did it?', m.verdicts, verdictId, (v) => { verdictId = v; });
    if (vstep === 2) choice('What carries your verdict?', m.reasons, reasonId, (v) => { reasonId = v; });
    const s = el('section', 'mys-card'); if (vstep === 3) s.append(el('h3', null, `Cite up to ${m.maxSupport} things you found`));
    const dk = el('div', 'desk'); const gd = el('div', 'desk-grid'); dk.append(gd);
    sess.notebook.forEach((e, i) => {
      const on = support.has(e.ref); const b = el('button', 'note-pick pin' + (on ? ' sel' : '')); b.style.setProperty('--tilt', `${((i * 37) % 7) - 3}deg`); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', `${e.who}: ${e.label}`);
      const c = entryCard(e); if (on) c.prepend(el('span', 'badge', 'Cited')); b.append(c);
      b.addEventListener('click', () => { if (on) support.delete(e.ref); else if (support.size < m.maxSupport) support.add(e.ref); render(); }); gd.append(b);
    });
    if (sess.notebook.length && vstep === 3) s.append(dk);
    if (!sess.notebook.length && vstep === 3) s.append(el('p', 'muted', 'Your notebook is empty. Go back and investigate.'));
    if (vstep === 3) root.append(s);
    if (note) root.append(el('p', 'warn', note));
    const row = el('div', 'foot');
    const back = el('button', 'ghost', vstep === 1 ? 'Back to the case' : 'Previous step'); back.addEventListener('click', () => { if (vstep === 1) phase = 'board'; else vstep -= 1; render(); window.scrollTo({ top: 0 }); });
    const go = el('button', 'cta', vstep < 3 ? 'Next' : 'Deliver verdict'); go.disabled = (vstep === 1 && !verdictId) || (vstep === 2 && !reasonId) || (vstep === 3 && (!verdictId || !reasonId));
    if (vstep < 3) { go.addEventListener('click', () => { vstep += 1; render(); window.scrollTo({ top: 0 }); }); row.append(go, back); root.append(row); return; }
    go.addEventListener('click', async () => {
      go.disabled = true;
      const r = await post<VerdictApi>(api.verdict, { verdictId, reasonId, support: [...support], contradictions: clashes });
      if (r.status === 'ok') { sess = r.session; reveal = r.reveal; phase = 'result'; finalePending = r.reveal.verdictCorrect && id === 'mystery-s1-08'; play('gavel'); setTimeout(() => { play(r.reveal.verdictCorrect ? 'correct' : 'incorrect'); if (r.reveal.progress?.newStamp) setTimeout(() => play('stamp'), 700); if (r.reveal.progress?.newAchievements.length) setTimeout(() => play('achievement'), 1200); }, 450); } else note = r.message;
      render(); window.scrollTo({ top: 0 });
    });
    row.append(go, back); root.append(row);
  }

  function result(): void {
    const rv = reveal!; const b = rv.breakdown;
    if (finalePending) {
      finalePending = false;
      const vk = portraits[verdictId]; const vc = m.characters.find((c) => c.id === verdictId);
      mountFinale(document.body, { explanation: rv.explanation, genuineContradictions: rv.genuineContradictions, truth: rv.truth, verdictText: rv.correctVerdict.text, proverb: rv.proverb, learned: rv.learned }, {
        verdictArtHtml: vk ? portraitImg(vk, 96, vc ? `Portrait of ${vc.name}` : '') : undefined,
        onBeat: (bt) => { if (bt.kind === 'verdict') play('revelation'); else if (bt.kind !== 'rise') play('flip'); },
        onDone: () => result(),
      });
    }
    root.replaceChildren(head('The ruling'));
    const hero = el('section', 'mys-result ' + (rv.verdictCorrect ? 'win' : 'lose'));
    hero.append(hootSprite(rv.verdictCorrect ? 'hoot-celebrate' : 'hoot-idea', 110));
    const stamp = el('div', 'stamp', rv.verdictCorrect ? 'CASE SOLVED' : 'NOT QUITE'); hero.append(stamp);
    hero.append(el('div', 'big-score', `${b.total}`), el('small', null, `out of 100  |  +${b.xp} XP`)); root.append(hero); feelIn(hero, rv.verdictCorrect ? 'pride' : 'regret');
    if (rv.progress) {
      const pg = el('div', 'prog'); const pr = rv.progress;
      pg.append(el('strong', null, `${pr.rank}  |  ${pr.xp} XP`));
      const bar = el('div', 'rankbar'); const f = el('i'); f.style.width = `${Math.min(100, (100 * pr.into) / pr.span)}%`; bar.append(f); pg.append(bar);
      pg.append(el('small', null, pr.nextRank ? `${pr.span - pr.into} XP to ${pr.nextRank}` : 'Top rank reached'));
      if (pr.newStamp) pg.append(el('p', 'newbadge', `New passport stamp: ${m.title}`));
      pr.newAchievements.forEach((a) => pg.append(el('p', 'newbadge', `Achievement unlocked: ${ACHIEVEMENTS.find((x) => x.id === a)?.name ?? a}`)));
      pg.append(el('small', null, `Daily streak: ${pr.streak}`)); root.append(pg);
    }
    const bd = el('section', 'mys-card'); bd.append(el('h3', null, 'Score breakdown'));
    const line = (l: string, v: number, mx: number, n?: string) => { const r = el('div', 'bd'); const top = el('div', 'bd-top'); top.append(el('span', null, l), el('b', null, `${v} / ${mx}`)); const bar = el('div', 'bd-bar'); const f = el('i'); f.style.width = `${(100 * v) / mx}%`; bar.append(f); r.append(top, bar); if (n) r.append(el('small', null, n)); bd.append(r); };
    line('Verdict', b.verdict, b.verdictMax, b.verdictNote);
    line('Reasoning', b.reasoning, b.reasoningMax, `Reason ${b.reasonPoints}/15, clashes ${b.contradictionsFound} of ${b.contradictionsTotal} found (${b.contradictionPoints}/15)`);
    line('Decisive evidence', b.evidence, b.evidenceMax, `You found ${b.decisiveFound} of ${b.decisiveTotal} decisive clues. Only the ones you cited as proof in your verdict earn evidence points.`);
    root.append(bd);
    const tr = el('section', 'mys-card'); tr.append(el('h3', null, 'What happened'), el('p', null, rv.truth), el('p', 'muted', `Right verdict: ${rv.correctVerdict.text}.`));
    rv.genuineContradictions.forEach((g) => tr.append(el('p', 'clue', g))); root.append(tr);
    if (rv.missedLeads.length) { const ml = el('section', 'mys-card'); ml.append(el('h3', null, 'Leads you missed')); rv.missedLeads.forEach((x) => ml.append(el('p', null, x))); root.append(ml); }
    const pv = el('section', 'mys-card proverb'); pv.append(el('h3', null, 'The proverb'), el('p', 'ar', rv.proverb.ar), el('p', null, `"${rv.proverb.en}"`), el('small', null, rv.proverb.note));
    rv.proverb.sources.forEach((u) => {
      const m = /https?:\/\/\S+/.exec(u); const label = u.replace(/https?:\/\/\S+/, '').replace(/[:\s]+$/, '') || 'Source';
      if (m) { const a = el('a', 'src', label); a.href = m[0]; a.target = '_blank'; a.rel = 'noopener noreferrer'; pv.append(a); } else pv.append(el('small', null, u));
    }); root.append(pv);
    if (rv.learned) { const lc = el('section', 'mys-card learned'); lc.append(el('h3', null, 'What you learned'), el('p', null, rv.learned)); root.append(lc); }
    if (rv.community) {
      const c = rv.community; const cm = el('section', 'mys-card'); cm.append(el('h3', null, 'The community'));
      cm.append(el('p', 'muted', c.total < 5 ? `Only ${c.total} verdict${c.total === 1 ? '' : 's'} so far, too few to read as a trend. Popularity is not proof.` : 'Popular is not the same as correct.'));
      m.verdicts.forEach((v) => { const n = c.distribution[v.id] ?? 0; const r = el('div', 'bd'); const t = el('div', 'bd-top'); t.append(el('span', null, v.text), el('b', null, String(n))); const bar = el('div', 'bd-bar'); const f = el('i'); f.style.width = `${c.total ? (100 * n) / c.total : 0}%`; bar.append(f); r.append(t, bar); cm.append(r); });
      if (c.top.length) { cm.append(el('h4', null, 'Top scores')); c.top.forEach((x, i) => cm.append(el('div', 'lb', `${i + 1}. u/${x.user}  ${x.score}`))); }
      root.append(cm);
    }
    if (!('perk' in api)) {
      const un = el('section', 'mys-card unlock'); un.append(hootSprite('hoot-hint', 72), el('h3', null, 'Your own investigation is open'), el('p', 'muted', 'You closed your first case. Now Hoot has a case picked for you, in your own order, that never touches the shared boards.'));
      const ub = el('button', 'cta', 'Start my investigation'); ub.addEventListener('click', () => { unlock(); play('doors'); void openPersonal(h, onBack); }); un.append(ub); root.append(un);
    }
    const shareBtn = el('button', 'ghost', 'Share result (no spoilers)');
    shareBtn.addEventListener('click', () => { const n = Number(/(\d+)$/.exec(m.id)?.[1] ?? 0); openShareCard({ el, root, onExit: () => render() }, { mode: 'perk' in api ? 'personal' : 'ranked', caseNumber: n || 1, score: rv.breakdown.total, verdictCorrect: rv.verdictCorrect, questionsUsed: m.questionBudget - sess.questionsLeft, questionBudget: m.questionBudget }); });
    root.append(shareBtn);
    const ex = el('button', 'cta', 'Back to the courthouse'); ex.addEventListener('click', onBack); const w = el('div', 'foot'); w.append(ex); root.append(w);
  }

  function render(): void {
    root.classList.toggle('verdict-bg', phase === 'verdict');
    if (phase === 'intro') intro(); else if (phase === 'board') board(); else if (phase === 'verdict') verdict(); else result();
  }
  render();
}


/** Plain-language explainer: what is saved per player and where. Facts match the server routes. */
function savedPanel(h: H): HTMLElement {
  const d = h.el('details', 'mys-card info'); const sm = h.el('summary', null, 'How your progress is saved');
  d.append(sm,
    h.el('p', null, 'Your progress is saved on the game server under your Reddit username, not in your browser. It follows you to any device where you are signed in to Reddit.'),
    h.el('p', null, 'Saved for you: your rank and XP, cases played and solved, streak, passport stamps, achievements and best score.'),
    h.el('p', null, 'Saved for your personal investigation: your specialization, difficulty, current case, finished cases with their scores, story decisions, notes and unlocked districts. Come back later and your case is waiting.'),
    h.el('p', null, 'Other players cannot read or change your progress, and yours does not change theirs. Personal investigations are practice: no ranked XP, and they never appear on the shared boards.'),
    h.el('p', 'muted', 'The game only uses your Reddit username to keep your progress apart from other players.'));
  return d;
}

const ONBOARDING: Array<{ title: string; body: string[]; button: string; pose: string }> = [
  { title: 'Order in the court!', pose: 'hoot-welcome', button: 'Show me around', body: ['Welcome, Investigator. I am Hoot, judge of this court. Every day a new case lands on my bench, and every case hides a proverb from somewhere in the world. Your job is to find out who did it, and to prove it.', 'This is fiction: the cases and people are invented.'] },
  { title: 'Start at the map', pose: 'hoot-hint', button: 'Next', body: ['The city map is your home. Tap Spice Lane to travel to the bazaar and step into the merchant\'s shop where today\'s case began.', 'Take your time. There is no timer.'] },
  { title: 'Look closely', pose: 'hoot-hint', button: 'Next', body: ['Touch the objects in the shop to inspect them. Inspecting is free and unlimited, so look at everything. Stuck? Tap Hint in the scene and I will point to an object you have not inspected yet.', 'Then question the witnesses. Each case lets you ask only a limited number of questions (usually 6), fewer than there are to ask. Choose well. Every case can be solved within its budget.'] },
  { title: 'Pin it down', pose: 'hoot-notebook', button: 'Next', body: ['What you find goes into your notebook. Pin statements and objects to the deduction desk and connect them with strings.', 'Nothing is judged while you work. Even when you present evidence, it stays neutral until you give your verdict.'] },
  { title: 'The verdict, in three steps', pose: 'hoot-hero', button: 'Next', body: ['1. Who did it? Pick one of the four.', '2. Why? Choose the reason that carries your verdict.', '3. Prove it. Cite up to 3 supports and up to 2 clashes, then deliver.', 'A daily case gets one scored attempt. A wrong verdict scores 0 for the verdict part, and there is no retry for score. Popularity is not proof: what other players pick does not make a verdict right. Evidence does.'] },
  { title: 'After your first case', pose: 'hoot-celebrate', button: 'To the map', body: ['Solve your first case and Hoot points you to your own investigation. It is practice: pick cases in your own order at a gentle, standard or sharp tier. It gives no ranked XP and no streak.', 'Your progress is saved to your Reddit username.'] },
];
const ONB_KEY = 'dv-onboarded-v1';
function onboardingSeen(): boolean { try { return localStorage.getItem(ONB_KEY) === '1'; } catch { return false; } }
function showOnboarding(h: H, root: HTMLElement, done: () => void): void {
  let i = 0;
  const draw = (): void => {
    const sc = ONBOARDING[i]!; const last = i === ONBOARDING.length - 1;
    const wrap = h.el('section', 'onb'); wrap.append(hootSprite(sc.pose, 110), h.el('h2', null, sc.title));
    sc.body.forEach((t) => wrap.append(h.el('p', null, t)));
    const dots = h.el('div', 'vprog'); ONBOARDING.forEach((_, k) => dots.append(h.el('span', 'vdot' + (k === i ? ' on' : ''), String(k + 1)))); wrap.append(dots);
    const nx = h.el('button', 'cta', sc.button); nx.addEventListener('click', () => { if (last) { try { localStorage.setItem(ONB_KEY, '1'); } catch { /* ignore */ } done(); } else { i += 1; draw(); } });
    const sk = h.el('button', 'ghost', 'Skip'); sk.addEventListener('click', () => { try { localStorage.setItem(ONB_KEY, '1'); } catch { /* ignore */ } done(); });
    wrap.append(nx); if (!last) wrap.append(sk);
    root.replaceChildren(wrap);
  };
  draw();
}

const PANELS: Array<[string, string[]]> = [
  ['Scoring (out of 100)', ['Your score is worked out on the server, out of 100.', 'Verdict (50): right verdict and at least 2 decisive clues cited = 50. One decisive clue cited = 38. Right verdict but you cited none of the decisive clues you held = 25. Right verdict with almost nothing found is a guess = 15. Wrong verdict = 0.', 'Reasoning (15): give the right reason. It counts in full once you cite at least one decisive clue, and half without.', 'Hints: the first is free, each later one costs 2 points, at most 6 in all.', 'Clashes (15): shared across the case\'s real contradictions. Each wrong or repeated pair costs 4 points. The part never goes below 0.', 'Evidence (20): scaled by how many decisive items you cite. Each non-decisive item you cite takes away half an item. The part never goes below 0.', 'Popularity is not proof. A verdict is scored on the evidence, never on how many players chose it.']],
  ['Support and clash', ['A support is something you found that backs your verdict: a witness statement or an object you inspected. Cite up to 3.', 'A clash is two things you found that cannot both be true: two statements, or a statement and an object. Cite up to 2 pairs. Pairs that are wrong or repeated cost points.']],
  ['Nothing is judged until the verdict', ['Moments where you present evidence are neutral. Nothing you pin or present is marked right or wrong. All of it is judged when you deliver your verdict.']],
  ['Questions, inspecting and hints', ['Inspecting objects is free and unlimited. Witness questions are limited per case (usually 6), fewer than are available, so you have to choose. Every case can be solved within its budget.', 'In a shop scene, the Hint button points to an object you have not inspected yet. It is free and does not change your score.']],
  ['One attempt', ['There is no timer. A daily or ranked case has one scored attempt. A wrong verdict scores 0 for the verdict part, and there is no retry for score.']],
  ['XP and ranks', ['In daily and ranked cases, your XP equals your case score. Ranks: Court Trainee 0, Junior Investigator 100, Senior Investigator 300, Court Judge 600, Cultural Judge 1000, High Judge 1600, Legend of Justice 2500.']],
  ['Streak', ['Your streak counts consecutive UTC days on which you delivered a daily verdict. Replaying on the same day does not add to it. Miss a day and the streak resets to 1.']],
  ['Passport and achievements', ['Each case has one stamp. You earn it once, with a correct verdict. This also works in personal investigations.', 'Achievements: First case. Sharp eye (found all the clashes). Clean sheet (a score of 100). Economy (90 or more with 4 questions or fewer). Three-day streak.']],
  ['Personal investigation', ['Cases in your own order at a tier: gentle, standard or sharp. It is practice: no ranked XP, no streak, and it never appears on shared boards. Your assigned case stays the same after a refresh. Cases are chosen from your username, so players get different orders. Map districts open as you finish cases.', 'You may also choose a specialization, with a small practice-only perk: Investigator (the notebook shows how many clues you hold from each witness), Judge (the verdict screen shows a checklist), Explorer (districts open one solved case earlier), Strategist (shows questions left for each witness).']],
  ['Votes and community picks', ['After you deliver a verdict on a daily case, you can see how other players voted. Popular is not the same as correct. With few votes it is not a trend.']],
];
function infoPanels(h: H): HTMLElement {
  const box = h.el('section', 'mys-card'); box.append(h.el('h3', null, 'How scoring works'));
  PANELS.forEach(([t, ps]) => { const d = h.el('details', 'info'); d.append(h.el('summary', null, t)); ps.forEach((p) => d.append(h.el('p', null, p))); box.append(d); });
  return box;
}

function soundButton(h: H): HTMLElement {
  const wrap = h.el('span', 'snd-wrap');
  const b = h.el('button', 'snd'); b.type = 'button';
  const on = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const off = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const paint = () => { b.innerHTML = isMuted() ? off : on; b.setAttribute('aria-pressed', String(!isMuted())); b.setAttribute('aria-label', isMuted() ? 'Turn sound on' : 'Mute sound'); };
  paint();
  b.addEventListener('click', () => { unlock(); setMuted(!isMuted()); paint(); });
  const amb = h.el('button', 'snd'); amb.type = 'button';
  amb.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 18V5l11-2v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="17.5" cy="15" r="2.5" fill="currentColor"/></svg>';
  const paintAmb = () => { amb.classList.toggle('snd-on', ambientOn()); amb.setAttribute('aria-pressed', String(ambientOn())); amb.setAttribute('aria-label', ambientOn() ? 'Turn district ambience off' : 'Turn district ambience on'); };
  paintAmb();
  amb.addEventListener('click', () => { unlock(); const on = !ambientOn(); if (on) setDistrict('court'); setAmbient(on); paintAmb(); });
  wrap.append(b, amb);
  return wrap;
}

const STAMP_KIND: Record<string, string> = { 'mystery-001': 'object', 'mystery-002': 'scene', 'mystery-003': 'letter', 'mystery-004': 'diary' };
const STAMP_HUE = ['#7a1f45', '#1f6f8b', '#8a4fb5', '#c26a1b', '#3b8c6b', '#b5403a'];
/** Original passport stamp: double ring, case emblem, notched edge. */
function stampSvg(id: string, name: string, earned: boolean, i: number): string {
  const c = earned ? STAMP_HUE[i % STAMP_HUE.length]! : '#8a7a68';
  const art = ART[STAMP_KIND[id] ?? 'object'] ?? '';
  return `<svg viewBox="0 0 200 200" width="84" height="84" role="img" aria-label="${earned ? 'Stamp earned: ' : 'Locked stamp: '}${name}"><circle cx="100" cy="100" r="92" fill="#fff3d6" stroke="${c}" stroke-width="6" stroke-dasharray="3 7"/><circle cx="100" cy="100" r="78" fill="none" stroke="${c}" stroke-width="5"/><g transform="translate(40 36) scale(.6)" opacity="${earned ? 1 : .35}" color="${c}">${art}</g><path d="M40 160h120" stroke="${c}" stroke-width="4"/><text x="100" y="180" text-anchor="middle" font-size="15" font-weight="800" fill="${c}" font-family="Georgia,serif">${earned ? 'SOLVED' : 'LOCKED'}</text></svg>`;
}

export async function openHub(h: H): Promise<void> {
  const { el, ico, root } = h;
  root.replaceChildren(el('p', 'muted center', 'Opening the courthouse...'));
  const res = (await (await fetch('/api/mystery/hub')).json()) as HubApi;
  if (res.status !== 'ok') { root.replaceChildren(el('p', 'muted center', res.message)); return; }
  if (!res.profile.played && !onboardingSeen()) { showOnboarding(h, root, () => { void openHub(h); }); return; }
  const back = () => { void openHub(h); };
  const bar = el('header', 'topbar'); const t = el('div', 'logo'); t.innerHTML = `<span class="logo-gavel">${ico('scales', 22)}</span><span>The Court</span>`;
  const quick = el('button', 'back-btn', 'Quick Verdict'); quick.addEventListener('click', h.onExit);
  bar.append(t, soundButton(h), quick);
  const stage = el('section', 'mys-stage'); stage.append(el('div', 'bg')); const hero = el('section', 'mys-hero'); hero.append(hootSprite(res.profile.played ? 'hoot-hero' : 'hoot-welcome', 120));
  const hello = el('div', 'mys-title'); hello.append(el('small', null, res.profile.played ? `Welcome back, u/${res.username}` : 'Investigate. Deduce. Deliver justice.'), el('h1', null, res.profile.played ? 'The court is in session' : 'Welcome to the court')); hero.append(hello);
  const rank = el('section', 'prog'); rank.append(el('strong', null, `${res.rank.name}  |  ${res.profile.xp} XP`));
  const rb = el('div', 'rankbar'); const rf = el('i'); rf.style.width = `${Math.min(100, (100 * res.rank.into) / res.rank.span)}%`; rb.append(rf); rank.append(rb);
  rank.append(el('small', null, res.rank.next ? `${res.rank.span - res.rank.into} XP to ${res.rank.next}` : 'Top rank reached'));
  const chips = el('div', 'chips');
  [`Streak ${res.profile.streak}`, `Best streak ${res.profile.bestStreak}`, `Solved ${res.profile.solved}/${res.profile.played}`, `Best score ${res.profile.bestScore}`].forEach((x) => chips.append(el('span', 'chip', x))); rank.append(chips);
  stage.append(hero); root.replaceChildren(bar, stage, rank);
  const td = el('section', 'mys-card today'); td.append(el('small', null, `Today's mystery  |  ${res.date} UTC`), el('h3', null, res.today.title));
  td.append(el('p', 'muted', res.today.done ? `Verdict delivered. Score ${res.today.score}/100. One scored attempt per case.` : 'One scored attempt. Six questions. Free evidence.'));
  const enter = (): void => { unlock(); play('doors'); void openMystery(h, res.today.id, back); };
  const go = el('button', 'cta', res.today.done ? 'See my ruling' : 'Enter the case'); go.addEventListener('click', enter); td.append(go);
  // Season One campaign entry (story mode; progress is separate from the ranked boards).
  const cp = el('section', 'mys-card today'); cp.append(el('small', null, 'Season One campaign'), el('h3', null, 'The Secrets of the Old City'), el('p', 'muted', 'Eight cases across the Old City. Recover the pages of the Book of Wisdom and open the Palace.'));
  const cpGo = el('button', 'cta', 'Enter the Old City'); cpGo.addEventListener('click', () => { unlock(); play('doors'); void openCampaign(h, back); }); cp.append(cpGo);
  // City map as the home entry. Districts open from the player's real personal progress; Spice Lane (the bazaar) always holds today's case.
  const cityCard = el('section', 'mys-card citycard'); cityCard.append(el('h3', null, 'The city'));
  const cinfo = el('p', 'muted', 'Tap Spice Lane to travel to the bazaar and today\'s case.');
  const cframe = el('div', 'map-frame city'); const cimg = new Image(); cimg.src = 'art/city/city.webp'; cimg.alt = 'Painted city map with six districts around the courthouse'; cimg.className = 'map-bg'; cframe.append(cimg);
  void (async () => {
    let open = new Set<string>(['spice_lane']);
    try { const pr = (await (await fetch('/api/personal/state')).json()) as { status: string; world?: { map?: Array<{ id: string; open: boolean }> } }; const mp = pr.world?.map; if (pr.status === 'ok' && mp) open = new Set(mp.filter((d) => d.open).map((d) => d.id).concat('spice_lane')); } catch { /* keep default */ }
    const lay = (await (await fetch('art/city/layout.json')).json()) as { regions: Record<string, { center: [number, number] }>; courthouse: { center: [number, number] } };
    const NAMES: Record<string, string> = { spice_lane: 'Spice Lane', harbor: 'Harbor', weavers_quarter: "Weavers' Quarter", mill_village: 'Mill Village', caravan_road: 'Caravan Road', festival_fairground: 'Festival Fairground' };
    Object.entries(lay.regions).forEach(([id, rg]) => {
      const isOpen = open.has(id);
      if (!isOpen) { const fg = new Image(); fg.src = `art/city/fog_${id}.webp`; fg.alt = ''; fg.className = 'map-fog'; fg.setAttribute('aria-hidden', 'true'); cframe.append(fg); }
      const b = el('button', 'map-pin' + (isOpen ? '' : ' locked') + (id === 'spice_lane' ? ' today' : '')); b.style.left = `${Math.max(24, Math.min(76, rg.center[0]))}%`; b.style.top = `${rg.center[1]}%`;
      b.setAttribute('aria-label', id === 'spice_lane' ? 'Spice Lane: travel to today\'s case' : isOpen ? NAMES[id] ?? id : `Locked district ${NAMES[id] ?? id}`);
      b.innerHTML = `${!isOpen ? '<img class="pin-gate" src="art/city/gate.webp" alt="" aria-hidden="true">' : `<span class="pin-dot">${id === 'spice_lane' ? ico('search', 16) : ico('check', 16)}</span>`}<span class="pin-name">${id === 'spice_lane' ? "Today's case" : NAMES[id] ?? id}</span>`;
      b.addEventListener('click', () => {
        play('paper');
        if (id === 'spice_lane') {
          cinfo.textContent = 'Travelling to Spice Lane...'; cframe.style.transformOrigin = `${rg.center[0]}% ${rg.center[1]}%`; cframe.classList.add('travel');
          setTimeout(enter, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 750);
        } else cinfo.textContent = isOpen ? `${NAMES[id] ?? id} is open in your personal investigation.` : `${NAMES[id] ?? id} is locked. Districts open as you finish personal investigation cases.`;
      });
      cframe.append(b);
    });
    const ch = el('div', 'map-pin court here'); ch.style.left = `${lay.courthouse.center[0]}%`; ch.style.top = `${lay.courthouse.center[1]}%`; ch.innerHTML = '<span class="pin-dot">&#9878;&#xFE0E;</span><span class="pin-name">You are here</span>'; cframe.append(ch);
  })();
  cityCard.append(cinfo, cframe); root.insertBefore(cityCard, stage); root.append(td); root.append(cp);
  if (res.archive.length) {
    const ar = el('section', 'mys-card'); ar.append(el('h3', null, 'Earlier cases'));
    res.archive.forEach((a) => { const b = el('button', 'row-btn'); b.append(el('span', null, a.title), el('b', null, a.done ? `${a.score}/100` : 'Not played')); b.addEventListener('click', () => { void openMystery(h, a.id, back); }); ar.append(b); });
    root.append(ar);
  }
  const pp = el('section', 'mys-card'); pp.append(el('h3', null, 'Cultural passport'), el('p', 'muted', 'Solve a case correctly to earn its stamp.'));
  const grid = el('div', 'stamps'); res.stamps.forEach((s, i) => { const c = el('div', 'stamp-cell' + (s.earned ? '' : ' locked')); c.innerHTML = stampSvg(s.id, s.name, s.earned, i); c.append(el('div', null, s.name)); grid.append(c); }); pp.append(grid); root.append(pp);
  const ac = el('section', 'mys-card'); ac.append(el('h3', null, 'Achievements'));
  const earnedN = res.achievements.filter((a) => a.earned).length;
  ac.append(el('p', 'muted ach-count', `${earnedN} of ${res.achievements.length} earned`));
  const acl = el('ul', 'ach-list');
  res.achievements.forEach((a) => {
    const pr = a.earned ? null : achievementProgress(a.id, res.profile);
    const r = el('li', 'ach ' + (a.earned ? 'earned' : 'locked'));
    r.setAttribute('aria-label', `${a.earned ? 'Earned' : 'Locked'}: ${a.name}. ${a.desc}${pr ? ` Progress ${pr.have} of ${pr.need}.` : ''}`);
    const txt = el('span', 'ach-text'); txt.append(el('b', null, a.name), el('small', null, a.desc));
    if (pr) txt.append(el('small', 'ach-prog', `Progress: ${pr.have} of ${pr.need}`));
    r.append(el('span', 'ach-state', a.earned ? 'Earned' : 'Locked'), txt);
    acl.append(r);
  });
  ac.append(acl); root.append(ac);
  root.append(infoPanels(h), savedPanel(h));
  const wk = el('section', 'mys-card'); wk.append(el('h3', null, 'This week'));
  wk.append(el('p', 'muted', res.weekly.total < 5 ? `Only ${res.weekly.total} verdict${res.weekly.total === 1 ? '' : 's'} delivered this week, so this board is tiny and not a trend.` : `${res.weekly.total} verdicts delivered this week.`));
  res.weekly.top.forEach((x, i) => wk.append(el('div', 'lb', `${i + 1}. u/${x.user}  ${x.score} points`))); root.append(wk);
  const me = el('section', 'mys-card'); me.append(el('h3', null, 'Your Adventure'), el('p', 'muted', 'Cases picked for you, in your own order. Practice mode, not ranked.')); const meGo = el('button', 'cta', 'Start your adventure'); meGo.addEventListener('click', () => { unlock(); void openPersonal(h, back); }); me.append(meGo); root.append(me);
  const sv = el('section', 'mys-card'); sv.append(el('h3', null, 'Survival'), el('p', 'muted', 'One life. Correct verdicts in a row until the first miss. Not ranked.')); const svGo = el('button', 'cta', 'Start a survival run'); svGo.addEventListener('click', () => { unlock(); void openSurvival(h, back); }); sv.append(svGo); root.append(sv);
  const du = el('section', 'mys-card'); du.append(el('h3', null, 'Duel'), el('p', 'muted', 'Same case, same question budget, one other real player. Higher server score wins.')); const duGo = el('button', 'cta', 'Open the duel hall'); duGo.addEventListener('click', () => { unlock(); void openDuel(h, back); }); du.append(duGo); root.append(du);
  const snd = el('section', 'mys-card'); const amb = el('button', 'row-btn'); const paintA = () => { amb.replaceChildren(el('span', null, 'Courtroom ambience (quiet loop)'), el('b', null, ambientOn() ? 'On' : 'Off')); };
  paintA(); amb.addEventListener('click', () => { unlock(); setAmbient(!ambientOn()); paintA(); }); snd.append(amb); root.append(snd);
}

type DistrictV = { id: string; name: string; blurb: string; unlockAt: number; open: boolean; cases: string[] };
type StoryV = { lean: string; mercy: number; firm: number; title: string | null; awaitingDecision: boolean; decided: string | null; offer: { kind: string; name: string; blurb: string } | null; side: { kind: string; name: string } | null; letter: { from: string; text: string } | null };
type PersonalState = {
  status: 'ok'; world: { spec: string | null; specs: ReadonlyArray<{ id: string; name: string; perk: string }>; tier: string; tierRule: { blurb: string }; finished: number; story: StoryV; poolSize: number; exhausted: boolean; map: DistrictV[]; history: Array<{ id: string; title: string; score: number | null; tier: string }> };
  mystery?: { id: string; title: string }; session?: { done: boolean };
} | { status: 'error'; message: string };

const TIER_LABEL: Record<string, string> = { gentle: 'Gentle', standard: 'Standard', sharp: 'Sharp' };
const SPEC_ICON: Record<string, string> = { investigator: 'search', judge: 'scales', explorer: 'scroll', strategist: 'books' };

/** Personal adventure: your own case order and tier. Never ranked, never on the shared boards. */
export async function openPersonal(h: H, onBack: () => void): Promise<void> {
  const { el, ico, root } = h;
  root.replaceChildren(el('p', 'muted center', 'Opening your case file...'));
  const res = (await (await fetch('/api/personal/state')).json()) as PersonalState;
  if (res.status !== 'ok') { root.replaceChildren(el('p', 'muted center', res.message), (() => { const b = el('button', 'ghost', 'Back'); b.addEventListener('click', onBack); return b; })()); return; }
  const w = res.world;
  const again = () => { void openPersonal(h, onBack); };
  const bar = el('header', 'topbar'); bar.append(el('div', 'logo', 'Your Adventure'), soundButton(h)); const back = el('button', 'back-btn', 'Back'); back.addEventListener('click', onBack); bar.append(back);
  root.replaceChildren(bar);
  // stage: courtroom, Hoot, and the player card
  const stage = el('section', 'mys-stage'); stage.append(el('div', 'bg')); const hero = el('div', 'mys-hero');
  hero.append(hootSprite(w.history.length ? 'hoot-hero' : 'hoot-welcome', 120));
  const t = el('div', 'mys-title'); t.append(el('small', null, w.spec ? `${w.spec[0]!.toUpperCase()}${w.spec.slice(1)}  |  ${TIER_LABEL[w.tier] ?? w.tier} tier${w.story.title ? '  |  ' + w.story.title : ''}` : 'Practice mode'), el('h1', null, w.history.length ? `${w.history.length} case${w.history.length === 1 ? '' : 's'} solved` : 'Your case file is open'));
  hero.append(t); stage.append(hero); root.append(stage);
  const scored = w.history.filter((x) => x.score !== null); const avg = scored.length ? Math.round(scored.reduce((a, x) => a + (x.score ?? 0), 0) / scored.length) : null;
  const prof = el('section', 'mys-card stats');
  [['Cases', String(w.finished)], ['Average', avg === null ? '-' : `${avg}/100`], ['Districts', `${w.map.filter((d) => d.open).length}/${w.map.length}`]].forEach(([k, v]) => { const c = el('div', 'stat'); c.append(el('b', null, v!), el('small', null, k!)); prof.append(c); });
  root.append(prof, el('p', 'muted center', 'Practice mode. Results here never touch the daily, weekly or ranked boards.'));
  if (res.mystery) {
    const cur = el('section', 'mys-card today'); cur.append(el('small', null, `Case ${w.finished + 1} of your adventure`), el('h3', null, res.mystery.title), el('p', 'muted', w.tierRule.blurb));
    const go = el('button', 'cta', res.session?.done ? 'See my ruling' : 'Enter your case'); go.addEventListener('click', () => { unlock(); play('doors'); void openMystery(h, res.mystery!.id, again, personalApi(w.spec)); }); cur.append(go);
    const sv = w.story;
    if (sv.letter && !res.session?.done) { const lt = el('section', 'mys-card letter'); lt.append(el('small', null, `A letter from ${sv.letter.from}`), el('p', null, sv.letter.text)); root.append(lt); }
    if (sv.side && !res.session?.done) cur.prepend(el('small', 'side-tag', `Side quest: ${sv.side.name}`));
    if (res.session?.done) {
      if (sv.awaitingDecision) {
        const dc = el('div', 'decision'); dc.append(el('p', null, 'The ruling is made. How do you treat the people involved? This is remembered and changes your next case.'));
        ([['mercy', 'Show mercy', 'Listen to their side and ask the court to be gentle.'], ['firm', 'Stay firm', 'Let the ruling stand as written.']] as const).forEach(([id, label, hint]) => {
          const b = el('button', 'row-btn'); b.append(el('span', null, `${label}: ${hint}`), el('b', null, 'Choose')); b.addEventListener('click', async () => { await post('/api/personal/decide', { choice: id }); again(); }); dc.append(b);
        });
        cur.append(dc);
      } else {
        if (sv.decided) cur.append(el('p', 'muted', `You chose: ${sv.decided === 'mercy' ? 'mercy' : 'firmness'}.`));
        if (sv.offer) {
          const sq = el('div', 'decision'); sq.append(el('strong', null, sv.offer.name), el('p', 'muted', sv.offer.blurb));
          const yes = el('button', 'cta', 'Take the side quest'); yes.addEventListener('click', async () => { await post('/api/personal/next', { side: true }); again(); });
          const no = el('button', 'ghost', 'Not now'); no.addEventListener('click', async () => { await post('/api/personal/next', { side: false }); again(); });
          sq.append(yes, no); cur.append(sq);
        } else { const nx = el('button', 'ghost', 'Next case'); nx.addEventListener('click', async () => { await post('/api/personal/next', {}); again(); }); cur.append(nx); }
      }
    }
    root.append(cur);
  } else root.append(el('p', 'muted center', w.exhausted ? 'You have solved every case in the current pool. New cases are added over time.' : 'No case available.'));
  const mp = el('button', 'row-btn'); mp.append(el('span', null, 'Map of regions'), el('b', null, `${w.map.filter((d) => d.open).length} open`)); mp.addEventListener('click', () => { play('paper'); mapScreen(); }); root.append(mp);
  const sp = el('section', 'mys-card'); sp.append(el('h3', null, w.spec ? 'Your specialization' : 'Choose a specialization'), el('p', 'muted', 'Changes practice mode only. Ranked daily and duels are identical for everyone.'));
  w.specs.forEach((x) => { const b = el('button', 'row-btn spec' + (w.spec === x.id ? ' on' : '')); const l = el('span'); l.innerHTML = `${ico(SPEC_ICON[x.id] ?? 'scales', 20)} <strong>${x.name}</strong><small>${x.perk.replace('Practice only: ', '')}</small>`; b.append(l, el('b', null, w.spec === x.id ? 'Chosen' : 'Choose')); b.addEventListener('click', async () => { await post('/api/personal/spec', { spec: x.id }); again(); }); sp.append(b); });
  root.append(sp);
  if (w.history.length) { const hi = el('section', 'mys-card'); hi.append(el('h3', null, 'Your case file')); w.history.forEach((x) => hi.append(el('div', 'lb', `${x.title}  ${x.score ?? '-'}/100  (${TIER_LABEL[x.tier] ?? x.tier})`))); root.append(hi); }

  function mapScreen(): void {
    const b2 = el('header', 'topbar'); b2.append(el('div', 'logo', 'Map'), soundButton(h)); const bk = el('button', 'back-btn', 'Back'); bk.addEventListener('click', again); b2.append(bk);
    root.replaceChildren(b2, el('p', 'muted center', 'Regions open as you finish cases. A game map for practice mode, not a claim about where any proverb comes from.'));
    const frame = el('div', 'map-frame city'); const img = new Image(); img.src = 'art/city/city.webp'; img.alt = 'Painted city map with six districts around the courthouse'; img.className = 'map-bg'; frame.append(img);
    const info = el('section', 'mys-card map-info'); info.append(el('p', 'muted', 'Tap a district.'));
    void fetch('art/city/layout.json').then((r) => r.json()).then((lay: { regions: Record<string, { center: [number, number] }>; courthouse: { center: [number, number] } }) => {
      w.map.forEach((d) => {
        const rg = lay.regions[d.id]; if (!rg) return;
        if (!d.open) { const fg = new Image(); fg.src = `art/city/fog_${d.id}.webp`; fg.alt = ''; fg.className = 'map-fog'; fg.setAttribute('aria-hidden', 'true'); frame.append(fg); }
        const b = el('button', 'map-pin' + (d.open ? '' : ' locked')); b.style.left = `${rg.center[0]}%`; b.style.top = `${rg.center[1]}%`;
        b.setAttribute('aria-label', d.open ? d.name : `Locked district, opens after ${d.unlockAt} solved cases`);
        b.innerHTML = `<span class="pin-dot">${d.open ? ico('check', 16) : '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="#e8e8f0"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="#e8e8f0" stroke-width="2.5"/></svg>'}</span><span class="pin-name">${d.open ? d.name : d.unlockAt + ' cases'}</span>`;
        b.addEventListener('click', () => { play('paper'); if (d.open) setDistrict(d.id as Parameters<typeof setDistrict>[0]); info.replaceChildren(el('h3', null, d.open ? d.name : 'Locked district'), el('p', 'muted', d.open ? d.blurb : `Opens after ${d.unlockAt} solved case${d.unlockAt === 1 ? '' : 's'}.`), ...(d.open ? [el('p', null, d.cases.length ? `Solved here: ${d.cases.join(', ')}` : 'No case solved here yet.')] : [])); });
        frame.append(b);
      });
      const ch = el('button', 'map-pin court'); ch.style.left = `${lay.courthouse.center[0]}%`; ch.style.top = `${lay.courthouse.center[1]}%`; ch.setAttribute('aria-label', 'The courthouse: back to your next case');
      ch.innerHTML = '<span class="pin-dot">&#9878;&#xFE0E;</span><span class="pin-name">Courthouse</span>'; ch.addEventListener('click', () => { play('paper'); setDistrict('court'); again(); }); frame.append(ch);
    });
    root.append(frame, info);
  }
}
