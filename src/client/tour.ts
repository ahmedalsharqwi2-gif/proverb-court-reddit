import { TOUR_STEPS, PRACTICE, markTourSeen } from './tour-steps';
import { play, unlock } from './audio';

/** Interactive first-time guide: three short steps with Hoot, including a practice clue flip and a practice pick.
 *  Practice never touches the server, the score or today's case. Skippable at any step, replayable from "?". */
export function showTour(onClose?: () => void): void {
  if (document.getElementById('dv-tour')) return;
  unlock();
  let i = 0;
  const opener = document.activeElement as HTMLElement | null;
  const ov = document.createElement('div');
  ov.id = 'dv-tour'; ov.className = 'tour-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'How to play');
  const close = (): void => { markTourSeen(); ov.remove(); opener?.focus?.({ preventScroll: true }); onClose?.(); };
  const draw = (): void => {
    const s = TOUR_STEPS[i]!; const last = i === TOUR_STEPS.length - 1;
    ov.innerHTML = '';
    const card = document.createElement('section'); card.className = 'tour-card';
    const img = document.createElement('img');
    img.className = 'tour-hoot ' + (s.kind === 'info' ? 'wave' : 'point'); img.src = `art/hoot/${s.pose}.webp`; img.alt = ''; img.width = 120; img.height = 120; img.decoding = 'async';
    const h = document.createElement('h2'); h.textContent = s.title;
    const p = document.createElement('p'); p.textContent = s.body;
    const live = document.createElement('p'); live.className = 'tour-live'; live.setAttribute('aria-live', 'polite');
    const next = document.createElement('button'); next.className = 'cta'; next.textContent = s.button;
    card.append(img, h, p);
    if (s.kind !== 'info') { next.disabled = true; }
    if (s.kind === 'flip') {
      const c = document.createElement('div'); c.className = 'flip tour-flip'; c.tabIndex = 0; c.setAttribute('role', 'button');
      c.setAttribute('aria-label', 'Practice evidence card. Tap to flip.');
      c.innerHTML = `<div class="flip-in"><span class="face front"><strong>${PRACTICE.clueTitle}</strong><small>Tap to flip</small></span><span class="face back"><strong>${PRACTICE.clueTitle}</strong><span></span></span></div>`;
      (c.querySelector('.back span') as HTMLElement).textContent = PRACTICE.clueText;
      const flipIt = (): void => { if (c.classList.contains('flipped')) return; c.classList.add('flipped'); play('flip'); live.textContent = 'Clue flipped. Read it, then tap Next.'; next.disabled = false; };
      c.addEventListener('click', flipIt);
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipIt(); } });
      card.append(c);
    }
    if (s.kind === 'pick') {
      const q = document.createElement('p'); q.className = 'tour-q'; q.textContent = PRACTICE.clueText + ' ' + PRACTICE.question; card.append(q);
      const list = document.createElement('div'); list.className = 'tour-opts';
      PRACTICE.options.forEach((o) => {
        const b = document.createElement('button'); b.className = 'tour-opt'; b.textContent = o.text;
        b.addEventListener('click', () => {
          play(o.right ? 'correct' : 'incorrect');
          live.textContent = o.right ? PRACTICE.right : PRACTICE.wrong;
          list.querySelectorAll('button').forEach((x) => x.classList.remove('good', 'bad'));
          b.classList.add(o.right ? 'good' : 'bad');
          next.disabled = !o.right;
        });
        list.append(b);
      });
      card.append(list);
    }
    card.append(live);
    const dots = document.createElement('div'); dots.className = 'tour-dots'; dots.setAttribute('aria-label', `Step ${i + 1} of ${TOUR_STEPS.length}`);
    TOUR_STEPS.forEach((_, k) => { const d = document.createElement('span'); d.className = k === i ? 'on' : ''; dots.append(d); });
    next.addEventListener('click', () => { if (last) close(); else { i += 1; draw(); } });
    card.append(dots, next);
    const skip = document.createElement('button'); skip.className = 'ghost'; skip.textContent = last ? 'Close' : 'Skip'; skip.addEventListener('click', close); card.append(skip);
    ov.append(card);
    (s.kind === 'info' ? next : (card.querySelector('.tour-flip,.tour-opt') as HTMLElement | null) ?? next).focus({ preventScroll: true });
  };
  ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.body.append(ov);
  draw();
}
