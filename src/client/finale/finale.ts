/** Finale reveal screen sequence for a solved case. Tap or press Enter/Space to advance, Skip to leave.
 *  Self-contained: renders only text the server sent (via buildFinaleBeats). Calls onBeat so the host can play sound. */
import './finale.css';
import { buildFinaleBeats } from '../../shared/finale';
import type { FinaleBeat, FinaleInput } from '../../shared/finale';

export type FinaleOptions = {
  /** Trusted markup for a small picture on the verdict beat (e.g. a portrait). Optional. */
  verdictArtHtml?: string | undefined;
  onBeat?: (beat: FinaleBeat, index: number) => void;
  onDone: () => void;
};
export type FinaleController = { unmount(): void };

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e;
}

export function mountFinale(host: HTMLElement, input: FinaleInput, opts: FinaleOptions): FinaleController {
  const beats = buildFinaleBeats(input);
  let i = 0; let done = false;
  const root = h('div', 'fin'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'The reveal');
  const glow = h('div', 'fin-glow'); const dots = h('div', 'fin-dots');
  beats.forEach(() => dots.append(h('i')));
  const skip = h('button', 'fin-skip', 'Skip'); skip.type = 'button';
  const stage = h('div', 'fin-stage'); stage.setAttribute('aria-live', 'polite');
  const next = h('button', 'fin-next', 'Continue'); next.type = 'button';
  root.append(glow, dots, skip, stage, next, h('div', 'fin-hint', 'Tap anywhere to go on'));
  host.append(root);

  const finish = (): void => { if (done) return; done = true; unmount(); opts.onDone(); };
  const show = (): void => {
    const b = beats[i]!; root.dataset.kind = b.kind;
    [...dots.children].forEach((d, n) => d.classList.toggle('on', n <= i));
    const card = h('div', 'fin-card');
    card.append(h('div', 'fin-label', b.label));
    if (b.kind === 'verdict' && opts.verdictArtHtml) { const a = h('div', 'fin-art'); a.innerHTML = opts.verdictArtHtml; card.append(a); }
    card.append(h('p', 'fin-text', b.text));
    if (b.sub) card.append(h('p', 'fin-sub', b.sub));
    stage.replaceChildren(card);
    next.textContent = i === beats.length - 1 ? 'See the ruling' : 'Continue';
    opts.onBeat?.(b, i);
  };
  const advance = (): void => { if (i >= beats.length - 1) finish(); else { i += 1; show(); } };
  const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') finish(); else if ((e.key === 'Enter' || e.key === ' ') && e.target === document.body) { e.preventDefault(); advance(); } };
  root.addEventListener('click', (e) => { if (e.target === skip) return; advance(); });
  skip.addEventListener('click', finish);
  document.addEventListener('keydown', onKey);
  function unmount(): void { document.removeEventListener('keydown', onKey); root.remove(); }
  show();
  return { unmount };
}
