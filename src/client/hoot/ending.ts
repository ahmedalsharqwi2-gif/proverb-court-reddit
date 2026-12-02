/** Ending E5: The Unwritten Page. An epilogue card shown after the ending card
 *  when the player saw one of E1 to E4, found all 8 Seal Marks (seal_8 included)
 *  and made a hoot_path choice. The server decides availability and sends the
 *  text and the variant line; this module only renders them. */
import './achievements.css';
import { e5ArtSrc } from './model';
import type { HootEndingE5View } from './model';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export type HootEndingE5Handlers = { onContinue?: () => void };
export type HootEndingE5Controller = { unmount(): void };

/** Modal epilogue card. Closes on the Continue button or Escape. */
export function mountHootEndingE5(
  root: HTMLElement,
  view: HootEndingE5View,
  handlers: HootEndingE5Handlers = {},
): HootEndingE5Controller {
  const overlay = h('div', 'hoot-e5');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', view.name);

  const card = h('section', 'hoot-e5-card');
  const art = document.createElement('img');
  art.className = 'hoot-e5-art';
  art.src = e5ArtSrc(view.variant);
  art.alt = '';
  art.setAttribute('aria-hidden', 'true');
  const close = h('button', 'hoot-e5-continue', 'Continue');
  close.type = 'button';
  card.append(
    art,
    h('p', 'hoot-e5-kicker', 'Beyond the eight pages'),
    h('h2', 'hoot-e5-name', view.name),
    h('p', 'hoot-e5-text', view.text),
    h('p', 'hoot-e5-variant', view.variantLine),
    close,
  );
  overlay.append(card);

  let gone = false;
  const finish = (): void => {
    if (gone) return;
    gone = true;
    overlay.remove();
    handlers.onContinue?.();
  };
  close.addEventListener('click', finish);
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      finish();
    }
  };
  overlay.addEventListener('keydown', onKey);
  root.append(overlay);
  close.focus();
  return { unmount: finish };
}
