/** Survival mode client: one life, consecutive correct verdicts. Talks only to /api/survival/*; holds no answer keys. */
import { openMystery } from './mystery';
import type { Api } from './mystery';
import { play, unlock } from './audio';

type H = {
  el: <K extends keyof HTMLElementTagNameMap>(t: K, c?: string | null, x?: string) => HTMLElementTagNameMap[K];
  ico: (n: string, s?: number) => string;
  judge: (m: 'think' | 'happy' | 'sad', s?: number) => HTMLElement;
  root: HTMLElement;
  onExit: () => void;
};
type SurvivalState = {
  status: 'ok';
  survival: {
    rule: string; lives: number; maxLives: number; streak: number; best: number; runs: number; lastRun: number | null;
    over: boolean; cleared: boolean; caseNo: number; board: { top: Array<{ user: string; best: number }>; mine: number };
  };
  mystery?: { id: string; title: string }; session?: { done: boolean }; reveal?: { verdictCorrect: boolean };
} | { status: 'error'; message: string };

const survivalApi: Api = { get: '/api/survival/state', ask: '/api/survival/ask', inspect: '/api/survival/inspect', verdict: '/api/survival/verdict' };

export async function openSurvival(h: H, onBack: () => void): Promise<void> {
  const { el, root } = h;
  root.replaceChildren(el('p', 'muted center', 'Opening survival...'));
  let res: SurvivalState;
  try { res = (await (await fetch('/api/survival/state')).json()) as SurvivalState; } catch { res = { status: 'error', message: 'could not reach the courthouse' }; }
  const backBtn = () => { const b = el('button', 'back-btn', 'Back'); b.type = 'button'; b.addEventListener('click', onBack); return b; };
  if (res.status !== 'ok') { root.replaceChildren(el('p', 'muted center', res.message), backBtn()); return; }
  const s = res.survival; const again = () => { void openSurvival(h, onBack); };
  const bar = el('header', 'topbar'); bar.append(el('div', 'logo', 'Survival'), backBtn());
  root.replaceChildren(bar);

  const stage = el('section', 'mys-card stats');
  [['Streak', String(s.streak)], ['Best', String(s.best)], ['Lives', `${s.lives}/${s.maxLives}`]].forEach(([k, v]) => { const c = el('div', 'stat'); c.append(el('b', null, v!), el('small', null, k!)); stage.append(c); });
  root.append(stage, el('p', 'muted center', 'One life. Deliver correct verdicts in a row; the first wrong one ends your run. Not ranked, separate from your adventure.'));

  const card = el('section', 'mys-card today');
  const doneCase = !!res.session?.done;
  if (s.cleared) {
    card.append(el('h3', null, 'You cleared every case'), el('p', 'muted', `Final run: ${s.lastRun ?? s.streak} in a row. New cases are added over time.`));
    const nx = el('button', 'cta', 'Start a new run'); nx.addEventListener('click', async () => { await fetch('/api/survival/next', { method: 'POST' }); again(); }); card.append(nx);
  } else if (s.over) {
    card.append(el('h3', null, 'Run over'), el('p', 'muted', `You held on for ${s.lastRun ?? 0} correct verdict${s.lastRun === 1 ? '' : 's'} in a row.`));
    if (res.mystery) { const see = el('button', 'ghost', 'See the ruling'); see.addEventListener('click', () => { unlock(); void openMystery(h, res.mystery!.id, again, survivalApi); }); card.append(see); }
    const nx = el('button', 'cta', 'Start a new run'); nx.addEventListener('click', async () => { await fetch('/api/survival/next', { method: 'POST' }); again(); }); card.append(nx);
  } else if (res.mystery) {
    card.append(el('small', null, `Case ${s.caseNo} of this run`), el('h3', null, res.mystery.title));
    const go = el('button', 'cta', doneCase ? 'See my ruling' : 'Enter the case'); go.addEventListener('click', () => { unlock(); play('doors'); void openMystery(h, res.mystery!.id, again, survivalApi); }); card.append(go);
    if (doneCase) { const nx = el('button', 'ghost', 'Next case'); nx.addEventListener('click', async () => { await fetch('/api/survival/next', { method: 'POST' }); again(); }); card.append(nx); }
  } else card.append(el('p', 'muted', 'No case available.'));
  root.append(card);

  const bd = el('section', 'mys-card'); bd.append(el('h3', null, 'Best runs'));
  if (!s.board.top.length) bd.append(el('p', 'muted', 'No runs on the board yet. Be the first.'));
  s.board.top.forEach((r, i) => bd.append(el('div', 'lb', `${i + 1}. ${r.user}  ${r.best}`)));
  root.append(bd);
}
