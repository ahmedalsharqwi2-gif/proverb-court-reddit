import type { MarksPublic, MarksAnswer } from '../../shared/puzzles-v3b';
import { h, btn, statusLine, hintBlock, wireSubmit } from './v3b-common';
import type { Result } from './v3b-common';

/** Case 5. Tap a carved sign, then tap its letter on the cooper's table. Answer = the decoded words, one space apart. */
export function mount(root: HTMLElement, spec: MarksPublic, onSubmit: (answer: MarksAnswer) => Promise<Result>): void {
  root.textContent = '';
  const card = h('section', 'pz pz-v3b pz-marks');
  card.setAttribute('aria-label', 'Carved mark decoder puzzle');
  card.append(h('h3', 'pz-title', spec.title), h('p', 'pz-hint', spec.prompt));
  const status = statusLine();

  const slots: Array<{ glyph: string; letter: string; el: HTMLButtonElement; g: number }> = [];
  const line = h('div', 'pz-carved');
  line.setAttribute('role', 'group');
  line.setAttribute('aria-label', 'The carved line');
  spec.groups.forEach((g, gi) => {
    const grp = h('div', 'pz-word');
    grp.setAttribute('role', 'group');
    grp.setAttribute('aria-label', `Word ${gi + 1} of ${spec.groups.length}`);
    g.forEach((glyph, si) => {
      const el = btn('pz-slot', '', '');
      const s = { glyph, letter: '', el, g: gi };
      slots.push(s);
      el.addEventListener('click', () => select(slots.indexOf(s)));
      grp.append(el);
      void si;
    });
    line.append(grp);
  });
  let cur = 0;
  const paint = () => {
    slots.forEach((s, i) => {
      s.el.textContent = '';
      s.el.append(h('span', 'pz-glyph', s.glyph), h('span', 'pz-letter', s.letter || '_'));
      s.el.setAttribute('aria-label', `Sign ${i + 1}, ${s.letter ? `reads ${s.letter}` : 'not decoded'}`);
      s.el.classList.toggle('pz-cur', i === cur);
      s.el.setAttribute('aria-pressed', String(i === cur));
    });
  };
  const select = (i: number) => { cur = Math.max(0, Math.min(slots.length - 1, i)); paint(); };
  card.append(line);

  card.append(h('p', 'pz-cap', "The cooper's table. Tap a letter for the selected sign."));
  const pad = h('div', 'pz-pad');
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', "The cooper's table of signs");
  for (const [letter, glyph] of Object.entries(spec.table).sort((a, b) => a[0].localeCompare(b[0]))) {
    const b = btn('pz-key', '', `${glyph} is ${letter}`);
    b.append(h('span', 'pz-glyph', glyph), h('span', 'pz-letter', letter));
    b.addEventListener('click', () => {
      // Fill every sign with this glyph so one tap decodes a repeated sign.
      const target = slots[cur]!;
      for (const s of slots) if (s.glyph === target.glyph) s.letter = letter;
      status.textContent = '';
      const next = slots.findIndex((s, i) => i > cur && !s.letter);
      select(next >= 0 ? next : cur);
    });
    pad.append(b);
  }
  const clear = btn('pz-key pz-clear', 'Clear', 'Clear the selected sign');
  clear.addEventListener('click', () => { const t = slots[cur]!; for (const s of slots) if (s.glyph === t.glyph) s.letter = ''; paint(); });
  pad.append(clear);
  card.append(pad);
  paint();

  const get = (): string => spec.groups.map((_, gi) => slots.filter((s) => s.g === gi).map((s) => s.letter || '?').join('')).join(' ');
  const submit = btn('pz-btn-primary', 'Submit my reading');
  wireSubmit(submit, status, get, onSubmit as never, 'The line is decoded.', 'Not quite.');
  card.append(submit, status, ...hintBlock(spec.hints));
  root.append(card);
}
