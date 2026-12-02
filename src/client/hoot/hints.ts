/** Hoot intro/outro hint overlay. Fetches the fixed content once; shows line + expression + movement.
 *  "Continue" records the hint as seen (unskipped); "Skip" or Escape closes without recording. */
import './hints.css';
import { findHint, hintId, poseFor } from '../../shared/hoot-hints.ts';
import type { HootContent } from '../../shared/hoot-types.ts';

/** Fetched fresh each time: the server only ships the lines the player has reached, so a cached copy goes stale. */
const loadContent = (): Promise<HootContent | null> =>
  fetch('/api/campaign/hoot/content').then((r) => (r.ok ? (r.json() as Promise<HootContent>) : null)).catch(() => null);

function mk<K extends keyof HTMLElementTagNameMap>(t: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(t); e.className = cls; if (text !== undefined) e.textContent = text; return e;
}

/** No-op when the case has no hint line (or content cannot load). Safe to call without awaiting. */
export function renderHintOverlay(container: HTMLElement, caseId: string, where: 'intro' | 'outro'): void {
  // A late overlay would shift the page under the player's finger and swallow their click, so if they
  // already interacted while it loaded, skip it (the hint is optional flavor).
  let touched = false;
  container.addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
  void loadContent().then((content) => {
    if (touched) return;
    const h = content ? findHint(content.hintLines, caseId, where) : undefined;
    if (!h) return;
    if (container.querySelector(`.hoot-hint[data-hint="${hintId(caseId, where)}"]`)) return;
    const box = mk('section', `hoot-hint hoot-pose-${poseFor(h.expression)}`);
    box.dataset.hint = hintId(caseId, where);
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Hoot says');
    const img = mk('img', 'hoot-hint-img'); img.src = `/hoot/hoot_${poseFor(h.expression)}.webp`; img.alt = ''; img.width = 96; img.height = 96;
    const body = mk('div', 'hoot-hint-body');
    body.append(mk('p', 'hoot-hint-name', 'Hoot'), mk('p', 'hoot-hint-line', `\u201C${h.line}\u201D`),
      mk('p', 'hoot-hint-note', `${h.expression} ${h.movement}`));
    const go = mk('button', 'cta hoot-hint-go', 'Continue'); go.type = 'button';
    const skip = mk('button', 'ghost hoot-hint-skip', 'Skip'); skip.type = 'button';
    const actions = mk('div', 'hoot-hint-actions'); actions.append(go, skip);
    body.append(actions); box.append(img, body);
    const close = () => { document.removeEventListener('keydown', onKey); box.remove(); };
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') close(); };
    go.onclick = () => {
      void fetch('/api/campaign/hoot/hint-seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: hintId(caseId, where) }) }).catch(() => undefined);
      close();
    };
    skip.onclick = close;
    document.addEventListener('keydown', onKey);
    container.prepend(box);
    go.focus({ preventScroll: true });
  });
}
