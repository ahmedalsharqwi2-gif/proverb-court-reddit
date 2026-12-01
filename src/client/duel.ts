/** Async duel client. Talks only to /api/duel/*; holds no answer keys. Reuses the investigation screen from mystery.ts. */
import { openMystery } from './mystery';
import type { Api } from './mystery';
import { parseInvite } from '../shared/duel';
import type { DuelInfo } from '../shared/duel';

type H = Parameters<typeof openMystery>[0];
type MineApi = { status: 'ok'; duels: Array<{ code: string; title: string; role: string; opponent: string | null; done: boolean; outcome: 'me' | 'them' | 'draw' | null }> } | { status: 'error'; message: string };
type CreateApi = { status: 'ok'; code: string; invite: string; duel: DuelInfo } | { status: 'error'; message: string };
type JoinApi = { status: 'ok'; code: string; duel: DuelInfo } | { status: 'error'; message: string };
type StateApi = { status: 'ok'; duel: DuelInfo } | { status: 'error'; message: string };

const duelApi = (code: string): Api => {
  const q = `?d=${encodeURIComponent(code)}`;
  return { get: `/api/duel/state${q}`, ask: `/api/duel/ask${q}`, inspect: `/api/duel/inspect${q}`, verdict: `/api/duel/verdict${q}`, perk: null };
};

async function call<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (await r.json()) as T;
}

const WORD = { me: 'You won', them: 'Your opponent won', draw: 'A draw' } as const;

/** Duel lobby: create a duel, paste a code or link to join, resume yours. Practice-free: never touches ranked boards. */
export async function openDuel(h: H, onBack: () => void): Promise<void> {
  const { el, root } = h;
  root.replaceChildren(el('p', 'muted center', 'Opening the duel hall...'));
  const again = () => { void openDuel(h, onBack); };
  const bar = el('header', 'topbar'); bar.append(el('div', 'logo', 'Duel'));
  const back = el('button', 'back-btn', 'Back'); back.type = 'button'; back.addEventListener('click', onBack); bar.append(back);
  const msg = el('p', 'muted center', '');
  const say = (t: string) => { msg.textContent = t; };

  const intro = el('section', 'mys-card');
  intro.append(el('h3', null, 'Async duel'), el('p', 'muted', 'You and one other real player get the same case and the same question budget. Play whenever you like. The server scores both rulings and the higher score wins. Duels are separate from ranked and personal play.'));

  const make = el('button', 'cta', 'Create a duel'); make.type = 'button';
  const invite = el('section', 'mys-card'); invite.hidden = true;
  make.addEventListener('click', async () => {
    make.disabled = true; say('Setting up the case...');
    const r = await call<CreateApi>('/api/duel/create', {}).catch(() => null);
    make.disabled = false;
    if (!r || r.status !== 'ok') { say(r && r.status === 'error' ? r.message : 'Could not create a duel.'); return; }
    say('');
    invite.hidden = false; invite.replaceChildren(el('h3', null, 'Invite code'));
    const code = el('div', 'lb', r.code); code.style.fontSize = '1.6rem'; code.style.letterSpacing = '0.15em'; code.style.textAlign = 'center';
    const copy = el('button', 'ghost', 'Copy code'); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(r.code); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy the code above'; } });
    const go = el('button', 'cta', 'Start my side'); go.type = 'button'; go.addEventListener('click', () => { void openMystery(h, r.code, again, duelApi(r.code)); });
    invite.append(code, el('p', 'muted', 'Send this code to the person you want to duel. Only they can join, and only as the second player. You can start now and they can play later.'), copy, go);
  });

  const joinCard = el('section', 'mys-card'); joinCard.append(el('h3', null, 'Join with a code or link'));
  const input = el('input') as HTMLInputElement; input.type = 'text'; input.placeholder = 'Paste a code or link'; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Duel code or link');
  const joinBtn = el('button', 'cta', 'Join duel'); joinBtn.type = 'button';
  const doJoin = async () => {
    const code = parseInvite(input.value);
    if (!code) { say('That does not look like a duel code.'); return; }
    joinBtn.disabled = true; say('Joining...');
    const r = await call<JoinApi>('/api/duel/join', { code }).catch(() => null);
    joinBtn.disabled = false;
    if (!r || r.status !== 'ok') { say(r && r.status === 'error' ? r.message : 'Could not join.'); return; }
    void openMystery(h, r.code, again, duelApi(r.code));
  };
  joinBtn.addEventListener('click', () => { void doJoin(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') void doJoin(); });
  joinCard.append(input, joinBtn);

  root.replaceChildren(bar, intro, make, invite, joinCard, msg);

  const list = await call<MineApi>('/api/duel/mine').catch(() => null);
  if (list && list.status === 'ok' && list.duels.length) {
    const mineCard = el('section', 'mys-card'); mineCard.append(el('h3', null, 'Your duels'));
    for (const d of list.duels) {
      const b = el('button', 'row-btn'); b.type = 'button';
      const status = d.outcome ? WORD[d.outcome] : d.done ? 'Waiting for opponent' : d.opponent ? 'Your move' : 'Waiting for a second player';
      b.append(el('span', null, `${d.title}${d.opponent ? ` vs ${d.opponent}` : ''}`), el('b', null, status));
      b.addEventListener('click', () => { void openMystery(h, d.code, again, duelApi(d.code)); });
      mineCard.append(b);
    }
    root.insertBefore(mineCard, msg);
  }
}

/** Small summary line for the result screen of a duel (used by the integrator if it wants one). */
export async function duelSummary(code: string): Promise<string> {
  const r = await call<StateApi>(`/api/duel/state?d=${encodeURIComponent(code)}`).catch(() => null);
  if (!r || r.status !== 'ok') return '';
  const o = r.duel.outcome;
  if (o) return `${WORD[o.winner]}: ${o.mine.score} to ${o.theirs.score}`;
  return r.duel.opponent ? (r.duel.opponentDone ? 'Result pending' : `Waiting for ${r.duel.opponent} to finish`) : 'Waiting for a second player';
}
