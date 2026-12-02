/** Hoot secret achievements UI: an unlock toast and the collection surface.
 *  Plain DOM, all text via textContent. Motion is CSS-gated behind
 *  prefers-reduced-motion. Locked tiles are placeholders: names and flavor
 *  (The Pupil's Name above all) stay hidden until the server reports the unlock. */
import './achievements.css';
import { play } from '../audio';
import { collectionProgress, tileText } from './model';
import type { HootAchievementView } from './model';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Transient toast for a freshly unlocked achievement. Tap to dismiss; it also
 *  dismisses itself. Announced politely to screen readers. */
export function showHootAchievementToast(ach: { name: string; flavor?: string }, durationMs = 4600): HTMLElement {
  const toast = h('div', 'hoot-toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  const mark = h('span', 'hoot-toast-mark', '✦');
  mark.setAttribute('aria-hidden', 'true');
  const body = h('span', 'hoot-toast-body');
  body.append(h('span', 'hoot-toast-kicker', 'Achievement unlocked'), h('span', 'hoot-toast-name', ach.name));
  if (ach.flavor) body.append(h('span', 'hoot-toast-flavor', ach.flavor));
  toast.append(mark, body);
  play('achievement');
  (document.body ?? document.documentElement).append(toast);
  let gone = false;
  const dismiss = (): void => {
    if (gone) return;
    gone = true;
    toast.classList.add('out');
    window.setTimeout(() => toast.remove(), reducedMotion() ? 0 : 240);
  };
  const timer = window.setTimeout(dismiss, durationMs);
  toast.addEventListener('click', () => {
    window.clearTimeout(timer);
    dismiss();
  });
  return toast;
}

export type HootCollectionController = {
  /** Re-render with fresh views (for example after a new unlock). */
  update(achievements: HootAchievementView[]): void;
};

/** The collection surface: one tile per secret achievement. */
export function mountHootAchievements(root: HTMLElement, achievements: HootAchievementView[]): HootCollectionController {
  const wrap = h('section', 'hoot-ach');
  wrap.setAttribute('aria-label', 'Secret achievements');
  const head = h('header', 'hoot-ach-head');
  head.append(h('h2', 'hoot-ach-title', 'Secret achievements'), h('p', 'hoot-ach-prog'));
  const grid = h('div', 'hoot-ach-grid');
  const live = h('p', 'hoot-ach-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  wrap.append(head, grid, live);
  root.append(wrap);

  function render(list: HootAchievementView[], announce: boolean): void {
    const prog = collectionProgress(list);
    const progEl = head.querySelector('.hoot-ach-prog');
    if (progEl) progEl.textContent = `${prog.unlocked} of ${prog.total} uncovered`;
    grid.replaceChildren(
      ...list.map((a) => {
        const t = tileText(a);
        const tile = h('div', `hoot-ach-tile ${a.unlocked ? 'unlocked' : 'locked'}`);
        const mark = h('span', 'hoot-ach-mark', a.unlocked ? '✦' : '?');
        mark.setAttribute('aria-hidden', 'true');
        tile.append(mark, h('span', 'hoot-ach-name', t.title), h('span', 'hoot-ach-flavor', t.text));
        tile.setAttribute('aria-label', a.unlocked ? `${t.title}: ${t.text}` : 'Secret achievement, locked');
        return tile;
      }),
    );
    if (announce) live.textContent = `${prog.unlocked} of ${prog.total} secret achievements uncovered`;
  }

  render(achievements, false);
  return { update: (list) => render(list, true) };
}
