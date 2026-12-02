/** Hoot secret achievements UI: an unlock toast and the collection surface.
 *  Plain DOM, all text via textContent. Motion is CSS-gated behind
 *  prefers-reduced-motion. Locked tiles are placeholders: names and flavor
 *  (The Pupil's Name above all) stay hidden until the server reports the unlock. */
import './achievements.css';
import { play } from '../audio';
import { collectionSummary, newlyUnlocked, tileModel } from './model';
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
export function showHootAchievementToast(ach: { name: string; flavor?: string }, durationMs = 5000): HTMLElement {
  const toast = h('div', 'hoot-toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.tabIndex = 0;
  toast.setAttribute('aria-label', `Achievement unlocked: ${ach.name}. Press Enter to dismiss.`);
  const mark = h('span', 'hoot-toast-mark', '\u2726');
  mark.setAttribute('aria-hidden', 'true');
  const body = h('span', 'hoot-toast-body');
  body.append(h('span', 'hoot-toast-kicker', 'Achievement unlocked'), h('span', 'hoot-toast-name', ach.name));
  toast.append(mark, body);
  toastQueue.push({ toast, durationMs });
  pumpToasts();
  return toast;
}

/** One toast at a time, at the top of the screen so it never covers the action buttons. */
const toastQueue: Array<{ toast: HTMLElement; durationMs: number }> = [];
let toastShowing = false;
function pumpToasts(): void {
  if (toastShowing) return;
  const next = toastQueue.shift();
  if (!next) return;
  toastShowing = true;
  const { toast, durationMs } = next;
  play('achievement');
  (document.body ?? document.documentElement).append(toast);
  let gone = false;
  let timer = 0;
  const dismiss = (): void => {
    if (gone) return;
    gone = true;
    window.clearTimeout(timer);
    toast.classList.add('out');
    window.setTimeout(() => { toast.remove(); toastShowing = false; pumpToasts(); }, reducedMotion() ? 0 : 240);
  };
  timer = window.setTimeout(dismiss, durationMs);
  toast.addEventListener('click', dismiss);
  toast.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); dismiss(); } });
}

export type HootCollectionController = {
  /** Re-render with fresh views (for example after a new unlock). */
  update(achievements: HootAchievementView[]): void;
};

/** The collection surface: one tile per secret achievement.
 *  Locked and unlocked read differently by word, mark and style. A progress bar shows only how many are
 *  uncovered, never which requirement is close. update() animates tiles that just unlocked. */
export function mountHootAchievements(root: HTMLElement, achievements: HootAchievementView[]): HootCollectionController {
  const wrap = h('section', 'hoot-ach');
  wrap.setAttribute('aria-labelledby', 'hoot-ach-title');
  const head = h('header', 'hoot-ach-head');
  const title = h('h2', 'hoot-ach-title', 'Secret achievements');
  title.id = 'hoot-ach-title';
  const prog = h('p', 'hoot-ach-prog');
  const bar = h('div', 'hoot-ach-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-labelledby', 'hoot-ach-title');
  bar.setAttribute('aria-valuemin', '0');
  const fill = h('div', 'hoot-ach-bar-fill');
  bar.append(fill);
  const hidden = h('p', 'hoot-ach-hidden');
  head.append(title, prog, bar, hidden);
  const grid = h('ul', 'hoot-ach-grid');
  const live = h('p', 'hoot-ach-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  wrap.append(head, grid, live);
  root.append(wrap);

  let current: HootAchievementView[] = [];
  function render(list: HootAchievementView[], announce: boolean): void {
    const fresh = announce ? newlyUnlocked(current, list) : [];
    const sum = collectionSummary(list);
    prog.textContent = sum.text;
    hidden.textContent = sum.hidden;
    bar.setAttribute('aria-valuemax', String(list.length));
    bar.setAttribute('aria-valuenow', String(list.filter((a) => a.unlocked).length));
    bar.setAttribute('aria-valuetext', sum.text);
    fill.style.width = `${sum.percent}%`;
    grid.replaceChildren(
      ...list.map((a, i) => {
        const t = tileModel(a, i, list.length);
        const li = h('li', `hoot-ach-tile ${t.state}${fresh.includes(i) ? ' just-unlocked' : ''}`);
        li.dataset.state = t.state;
        const mark = h('span', 'hoot-ach-mark', t.mark);
        mark.setAttribute('aria-hidden', 'true');
        const badge = h('span', 'hoot-ach-badge', fresh.includes(i) ? 'New: Unlocked' : t.badge);
        li.append(mark, badge, h('span', 'hoot-ach-name', t.title), h('span', 'hoot-ach-flavor', t.text));
        li.setAttribute('aria-label', t.aria);
        return li;
      }),
    );
    if (fresh.length) live.textContent = `Unlocked: ${fresh.map((i) => (list[i] as { name: string }).name).join(', ')}. ${sum.text}`;
    else if (announce) live.textContent = sum.text;
    current = list;
  }

  render(achievements, false);
  return { update: (list) => render(list, true) };
}
