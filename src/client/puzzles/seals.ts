import type { SealsPublic, SealsAnswer } from '../../shared/puzzles-v3b';
import { h, btn, statusLine, hintBlock, wireSubmit } from './v3b-common';
import type { Result } from './v3b-common';

/** Case 6. Compare the certified map with the ground, mark mismatches, then pick what was disturbed. */
export function mount(root: HTMLElement, spec: SealsPublic, onSubmit: (answer: SealsAnswer) => Promise<Result>): void {
  root.textContent = '';
  const card = h('section', 'pz pz-v3b pz-seals');
  card.setAttribute('aria-label', 'Seal and stone comparison puzzle');
  card.append(h('h3', 'pz-title', spec.title), h('p', 'pz-hint', spec.prompt));
  const status = statusLine();

  const marked = new Set<number>();
  const list = h('ul', 'pz-pairs');
  spec.rows.forEach((r, i) => {
    const li = h('li', 'pz-pair');
    li.append(h('p', 'pz-strong', r.label));
    const a = h('p', 'pz-line'); a.append(h('span', 'pz-tag', 'M'), document.createTextNode(r.map));
    const b = h('p', 'pz-line'); b.append(h('span', 'pz-tag pz-tag-g', 'G'), document.createTextNode(r.ground));
    const t = btn('pz-toggle', 'Matches', `${r.label}: mark as not matching`);
    t.setAttribute('aria-pressed', 'false');
    t.addEventListener('click', () => {
      const on = !marked.has(i);
      if (on) marked.add(i); else marked.delete(i);
      t.setAttribute('aria-pressed', String(on));
      t.textContent = on ? 'Does not match' : 'Matches';
      t.classList.toggle('pz-on', on);
      status.textContent = '';
    });
    li.append(a, b, t);
    list.append(li);
  });
  card.append(h('p', 'pz-cap', 'M is the certified map. G is the ground.'), list);

  card.append(h('h4', 'pz-sub', 'Which one was disturbed?'));
  let pick = '';
  const grp = h('div', 'pz-opts');
  grp.setAttribute('role', 'radiogroup');
  grp.setAttribute('aria-label', 'Which one was disturbed');
  const opts: HTMLButtonElement[] = [];
  spec.options.forEach((o) => {
    const b = btn('pz-opt', o.text, o.text);
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.addEventListener('click', () => {
      pick = o.id;
      opts.forEach((x) => { const on = x === b; x.setAttribute('aria-checked', String(on)); x.classList.toggle('pz-on', on); });
      status.textContent = '';
    });
    opts.push(b);
    grp.append(b);
  });
  card.append(grp);

  const submit = btn('pz-btn-primary', 'Submit my findings');
  wireSubmit(submit, status, () => ({ differs: [...marked].sort((a, b) => a - b), disturbed: pick }), onSubmit as never, 'The stones are what changed.', 'Not quite.');
  card.append(submit, status, ...hintBlock(spec.hints));
  root.append(card);
}
