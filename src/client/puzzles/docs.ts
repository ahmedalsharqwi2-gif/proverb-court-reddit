import type { DocsPublic, DocsAnswer } from '../../shared/puzzles-v3b';
import { h, btn, statusLine, hintBlock, wireSubmit } from './v3b-common';
import type { Result } from './v3b-common';

/** Case 3. Put torn pieces in order, then mark the parts of the pasted sheet the old words do not support. */
export function mount(root: HTMLElement, spec: DocsPublic, onSubmit: (answer: DocsAnswer) => Promise<Result>): void {
  root.textContent = '';
  const card = h('section', 'pz pz-v3b pz-docs');
  card.setAttribute('aria-label', 'Document reconstruction puzzle');
  card.append(h('h3', 'pz-title', spec.title), h('p', 'pz-hint', spec.prompt));
  const status = statusLine();

  card.append(h('h4', 'pz-sub', '1. The torn pieces'));
  let items = spec.fragments.map((f) => ({ ...f }));
  const list = h('ol', 'pz-events');
  const rebuilt = h('p', 'pz-rebuilt');
  rebuilt.setAttribute('aria-label', 'Your rebuilt sentence');
  const render = (focusId?: string, dir?: 'up' | 'down') => {
    list.textContent = '';
    items.forEach((it, i) => {
      const li = h('li', 'pz-event');
      li.append(h('span', 'pz-num', String(i + 1)), h('span', 'pz-text', it.text));
      const ctr = h('div', 'pz-move');
      const up = btn('pz-mv', 'Move up', `Move up: ${it.text}`); up.disabled = i === 0;
      const dn = btn('pz-mv', 'Move down', `Move down: ${it.text}`); dn.disabled = i === items.length - 1;
      const move = (d: number, dr: 'up' | 'down') => {
        const j = i + d;
        [items[i], items[j]] = [items[j]!, items[i]!];
        status.className = 'pz-status';
        status.textContent = `Moved to position ${j + 1} of ${items.length}.`;
        render(it.id, dr);
      };
      up.addEventListener('click', () => move(-1, 'up'));
      dn.addEventListener('click', () => move(1, 'down'));
      ctr.append(up, dn);
      li.append(ctr);
      list.append(li);
      if (it.id === focusId) { const p = dir === 'up' ? up : dn; (p.disabled ? (dir === 'up' ? dn : up) : p).focus(); }
    });
    rebuilt.textContent = items.map((x) => x.text).join(' ');
  };
  render();
  card.append(list, h('p', 'pz-cap', 'Your sentence so far:'), rebuilt);

  card.append(h('h4', 'pz-sub', '2. The pasted sheet'), h('p', 'pz-hint', 'Mark each part the old words do not support.'));
  const marked = new Set<number>();
  const rows = h('ul', 'pz-pairs');
  spec.pasted.forEach((p, i) => {
    const li = h('li', 'pz-pair');
    const line = h('p', 'pz-line');
    line.append(h('span', 'pz-tag', String(i + 1)), h('span', 'pz-strong', `${p.label}: `), document.createTextNode(p.text));
    const t = btn('pz-toggle', 'Matches the old words', `${p.label}: mark as changed`);
    t.setAttribute('aria-pressed', 'false');
    t.addEventListener('click', () => {
      const on = !marked.has(i);
      if (on) marked.add(i); else marked.delete(i);
      t.setAttribute('aria-pressed', String(on));
      t.textContent = on ? 'Changed' : 'Matches the old words';
      t.classList.toggle('pz-on', on);
      status.textContent = '';
    });
    li.append(line, t);
    rows.append(li);
  });
  card.append(rows);

  const submit = btn('pz-btn-primary', 'Submit my reading');
  wireSubmit(submit, status, () => ({ order: items.map((x) => x.id), altered: [...marked].sort((a, b) => a - b) }), onSubmit as never, 'The old sheet is rebuilt.', 'Not quite.');
  card.append(submit, status, ...hintBlock(spec.hints));
  root.append(card);
}
