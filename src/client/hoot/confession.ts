/** Hoot confession scene (8 beats), hoot_path choice step, and the E5 ending surface.
 *  Plain DOM. All content goes in via textContent. Text-first: art is progressive enhancement. */
import './hoot.css';
import type { HootContent, HootChoiceOption, HootStateApi } from '../../shared/hoot-types.ts';
import { isMuted, reducedMotion } from '../audio.ts';

const ART = '/hoot/';
/** Beat number -> Hoot pose file (no Hoot on beat 1: the climb). Flashback inset on beats 3 and 4. */
const POSE: Record<number, string | undefined> = { 2: 'hoot_regretful', 3: 'hoot_regretful', 4: 'hoot_regretful', 5: 'hoot_sad', 6: 'hoot_sad', 7: 'hoot_resolute', 8: 'hoot_resolute' };
const FLASHBACK = new Set([3, 4]);
/** Choice card art (being redone upstream). Missing or broken images are removed, text stays. */
const CARD: Record<string, string> = { hoot_stay: 'card_forgive', hoot_time: 'card_distance', hoot_part: 'card_mentor' };

export type ConfessionApi = {
  postChoice(optionId: string): Promise<{ ok: boolean; choice?: string }>;
  getState(): Promise<HootStateApi>;
};
export type ConfessionHandlers = { onChosen?(choice: string): void; onDone?(choice: string): void };

export const defaultApi: ConfessionApi = {
  async postChoice(optionId) {
    try {
      const r = await fetch('/api/campaign/hoot/choice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ optionId }) });
      return (await r.json()) as { ok: boolean; choice?: string };
    } catch { return { ok: false }; }
  },
  async getState() { return (await (await fetch('/api/campaign/hoot/state')).json()) as HootStateApi; },
};
export async function fetchHootContent(): Promise<HootContent> { return (await (await fetch('/api/campaign/hoot/content')).json()) as HootContent; }

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function img(src: string, cls: string): HTMLImageElement {
  const i = h('img', cls); i.alt = ''; i.decoding = 'async'; i.src = src;
  i.addEventListener('error', () => i.remove(), { once: true });
  return i;
}

/** Beat 1 only: rope creak and distant bells, synthesized (no audio files). Silent when muted or reduced motion. */
function climbSound(): () => void {
  if (isMuted() || reducedMotion) return () => undefined;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
    const creak = () => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(90 + Math.random() * 40, t); o.frequency.linearRampToValueAtTime(60 + Math.random() * 30, t + 0.5);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.04, t + 0.1); g.gain.linearRampToValueAtTime(0, t + 0.55);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.6);
    };
    const bell = () => {
      const t = ctx.currentTime; const f = 220 + Math.random() * 60;
      for (const [m, a] of [[1, 0.03], [2.76, 0.015], [5.4, 0.006]] as const) {
        const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 3.6);
      }
    };
    void ctx.resume().catch(() => undefined);
    creak(); const a = window.setInterval(creak, 1700); const b = window.setInterval(bell, 5200); window.setTimeout(bell, 1200);
    return () => { window.clearInterval(a); window.clearInterval(b); window.setTimeout(() => void ctx.close().catch(() => undefined), 4000); };
  } catch { return () => undefined; }
}

export type ConfessionController = { destroy(): void };

export function mountConfession(root: HTMLElement, content: HootContent, initial: HootStateApi, handlers: ConfessionHandlers = {}, api: ConfessionApi = defaultApi): ConfessionController {
  const beats = [...content.confession.beats].sort((a, b) => a.n - b.n);
  const choiceBeat = 7; // the choice menu appears at the end of beat 7; beat 8 follows the choice
  let choice = initial.choice;
  let idx = 0;
  let stopSound: () => void = () => undefined;
  let busy = false;

  const scene = h('section', `hc${reducedMotion ? ' hc-still' : ''}`);
  scene.setAttribute('aria-label', 'Hoot confession');
  const bg = img(`${ART}bg_confession.webp`, 'hc-bg');
  const flash = h('div', 'hc-flash'); flash.setAttribute('aria-hidden', 'true');
  const hoot = h('div', 'hc-hoot'); hoot.setAttribute('aria-hidden', 'true');
  const panel = h('div', 'hc-panel');
  const count = h('p', 'hc-count');
  const text = h('p', 'hc-text'); text.setAttribute('aria-live', 'polite');
  const actions = h('div', 'hc-actions');
  const next = h('button', 'hc-btn', 'Continue'); next.type = 'button';
  panel.append(count, text, actions);
  scene.append(bg, flash, hoot, panel);
  root.replaceChildren(scene);

  const setArt = (n: number) => {
    scene.dataset.beat = String(n);
    hoot.replaceChildren(); flash.replaceChildren();
    const pose = FLASHBACK.has(n) ? undefined : POSE[n]; if (pose) hoot.append(img(`${ART}${pose}.webp`, 'hc-hoot-img'));
    if (FLASHBACK.has(n)) flash.append(img(`${ART}flashback_mentor.webp`, 'hc-flash-img'));
  };

  const show = (i: number) => {
    idx = i; const b = beats[i]; if (!b) return;
    setArt(b.n);
    // Re-trigger the text fade; reduced motion has no transition.
    text.textContent = b.text;
    if (!reducedMotion && typeof text.animate === 'function') text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1400, easing: 'ease' });
    count.textContent = `${b.n} / ${beats.length}`;
    if (b.n === 1) { stopSound(); stopSound = climbSound(); } else { stopSound(); stopSound = () => undefined; }
    actions.replaceChildren();
    if (b.n === choiceBeat && !choice) { showChoice(); return; }
    if (b.n === beats[beats.length - 1]?.n) {
      const done = h('button', 'hc-btn', 'Close the Book'); done.type = 'button';
      done.addEventListener('click', () => { scene.classList.add('hc-end'); handlers.onDone?.(choice ?? ''); });
      actions.append(done); done.focus(); return;
    }
    actions.append(next); next.focus({ preventScroll: true });
  };
  next.addEventListener('click', () => show(Math.min(idx + 1, beats.length - 1)));

  function showChoice() {
    const opts = content.choice.options;
    const list = h('div', 'hc-choices'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Your answer to Hoot');
    next.remove();
    for (const o of opts) {
      const b = h('button', 'hc-choice'); b.type = 'button'; b.dataset.flag = o.setsFlag;
      const art = CARD[o.setsFlag]; if (art) b.append(img(`${ART}${art}.webp`, 'hc-card'));
      b.append(h('span', 'hc-choice-label', o.label));
      b.addEventListener('click', () => confirmChoice(o, b));
      list.append(b);
    }
    actions.replaceChildren(list);
    (list.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
  }

  function confirmChoice(o: HootChoiceOption, opener: HTMLElement) {
    if (busy || choice) return;
    const veil = h('div', 'hc-veil');
    const dlg = h('div', 'hc-dialog'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'hc-dlg-t');
    const t = h('p', 'hc-dlg-t', 'This answer is permanent.'); t.id = 'hc-dlg-t';
    const q = h('p', 'hc-dlg-q', `"${o.label}"`);
    const note = h('p', 'hc-dlg-note', 'You cannot change it later.');
    const err = h('p', 'hc-dlg-err'); err.setAttribute('role', 'alert');
    const row = h('div', 'hc-dlg-row');
    const back = h('button', 'hc-btn hc-ghost', 'Go back'); back.type = 'button';
    const ok = h('button', 'hc-btn', 'Confirm'); ok.type = 'button';
    row.append(back, ok); dlg.append(t, q, note, err, row); veil.append(dlg); scene.append(veil);
    const close = () => { veil.remove(); opener.focus({ preventScroll: true }); };
    back.addEventListener('click', () => { if (!busy) close(); });
    veil.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) close(); if (e.key === 'Tab') { const f = [back, ok].filter((x) => !x.disabled); const i = f.indexOf(document.activeElement as HTMLButtonElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length]?.focus(); } });
    ok.addEventListener('click', async () => {
      if (busy) return; busy = true; ok.disabled = true; back.disabled = true; err.textContent = '';
      const r = await api.postChoice(o.setsFlag);
      if (r.ok && r.choice) { choice = r.choice; }
      else { // Maybe already recorded (double submit, other tab): trust the server state.
        try { const s = await api.getState(); if (s.choice) choice = s.choice; } catch { /* offline */ }
      }
      busy = false;
      if (choice) { veil.remove(); handlers.onChosen?.(choice); show(Math.min(idx + 1, beats.length - 1)); }
      else { ok.disabled = false; back.disabled = false; err.textContent = 'Could not save your answer. Try again.'; }
    });
    ok.focus();
  }

  show(0);
  return { destroy() { stopSound(); root.replaceChildren(); } };
}

/** E5 surface: only when endingE5Available and a choice exists. Returns false (renders nothing) otherwise. */
export function mountEndingE5(root: HTMLElement, content: HootContent, state: HootStateApi, onBack?: () => void): boolean {
  const e = content.endingE5;
  const variant = state.choice ? e.variants[state.choice] : undefined;
  if (!state.endingE5Available || !state.choice || !variant) { root.replaceChildren(); return false; }
  const wrap = h('section', `hc-e5${reducedMotion ? ' hc-still' : ''}`); wrap.dataset.choice = state.choice;
  wrap.setAttribute('aria-label', e.name);
  const bg = img(`${ART}bg_confession.webp`, 'hc-bg');
  const card = h('div', 'hc-e5-card');
  card.append(h('p', 'hc-e5-key', 'Ending E5'), h('h2', 'hc-e5-name', e.name), h('p', 'hc-e5-text', e.text), h('p', 'hc-e5-variant', variant));
  if (onBack) { const back = h('button', 'hc-btn', 'Back to the Old City'); back.type = 'button'; back.addEventListener('click', onBack); card.append(back); }
  wrap.append(bg, card); root.replaceChildren(wrap);
  return true;
}

/** Convenience: fetch content and state, then mount the confession if available. */
export async function startConfession(root: HTMLElement, handlers: ConfessionHandlers = {}, api: ConfessionApi = defaultApi): Promise<ConfessionController | null> {
  const [content, state] = await Promise.all([fetchHootContent(), api.getState()]);
  if (!state.confessionAvailable) return null;
  return mountConfession(root, content, state, handlers, api);
}
