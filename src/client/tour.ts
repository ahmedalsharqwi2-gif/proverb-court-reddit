import { TOUR_STEPS, markTourSeen } from './tour-steps';

/** Interactive first-time guide: three short steps with Hoot. Skippable at any step,
 *  replayable from the "How to play" button. Never blocks play: closing it just removes the overlay. */
export function showTour(onClose?: () => void): void {
  if (document.getElementById('dv-tour')) return;
  let i = 0;
  const ov = document.createElement('div');
  ov.id = 'dv-tour'; ov.className = 'tour-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'How to play');
  const close = (): void => { markTourSeen(); ov.remove(); onClose?.(); };
  const draw = (): void => {
    const s = TOUR_STEPS[i]!; const last = i === TOUR_STEPS.length - 1;
    ov.innerHTML = '';
    const card = document.createElement('section'); card.className = 'tour-card';
    const img = document.createElement('img');
    img.className = 'tour-hoot'; img.src = `art/hoot/${s.pose}.webp`; img.alt = ''; img.width = 120; img.height = 120; img.decoding = 'async';
    const h = document.createElement('h2'); h.textContent = s.title;
    const p = document.createElement('p'); p.textContent = s.body;
    const dots = document.createElement('div'); dots.className = 'tour-dots'; dots.setAttribute('aria-label', `Step ${i + 1} of ${TOUR_STEPS.length}`);
    TOUR_STEPS.forEach((_, k) => { const d = document.createElement('span'); d.className = k === i ? 'on' : ''; dots.append(d); });
    const next = document.createElement('button'); next.className = 'cta'; next.textContent = s.button;
    next.addEventListener('click', () => { if (last) close(); else { i += 1; draw(); } });
    card.append(img, h, p, dots, next);
    if (!last) {
      const skip = document.createElement('button'); skip.className = 'ghost'; skip.textContent = 'Skip';
      skip.addEventListener('click', close); card.append(skip);
    }
    ov.append(card);
    next.focus({ preventScroll: true });
  };
  ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.body.append(ov);
  draw();
}
