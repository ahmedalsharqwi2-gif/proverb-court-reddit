                                                          

                                
                                                     

function h                                       (tag   , cls         , text         )                           {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** List of line pairs. Each pair has a "Differs" toggle. Answer = indexes marked as different. */
export function mount(root             , spec            , onSubmit                                       )       {
  root.textContent = '';
  const card = h('section', 'pz pz-compare');
  card.setAttribute('aria-label', 'Compare puzzle');
  card.append(h('h3', 'pz-title', 'Compare the two accounts'), h('p', 'pz-hint', 'Mark every line where the two accounts do not match.'));

  const n = Math.min(spec.a.length, spec.b.length);
  const marked = new Set        ();
  const list = h('ol', 'pz-pairs');
  const status = h('p', 'pz-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  for (let i = 0; i < n; i++) {
    const li = h('li', 'pz-pair');
    const a = h('p', 'pz-line');
    a.append(h('span', 'pz-tag', 'A'), document.createTextNode(spec.a[i] ));
    const b = h('p', 'pz-line');
    b.append(h('span', 'pz-tag', 'B'), document.createTextNode(spec.b[i] ));
    const t = h('button', 'pz-btn pz-toggle', 'Same');
    t.type = 'button';
    t.setAttribute('aria-pressed', 'false');
    t.setAttribute('aria-label', `Line ${i + 1}: mark as differs`);
    t.addEventListener('click', () => {
      const on = !marked.has(i);
      if (on) marked.add(i); else marked.delete(i);
      t.setAttribute('aria-pressed', String(on));
      t.textContent = on ? 'Differs' : 'Same';
      t.classList.toggle('pz-on', on);
      status.textContent = '';
    });
    li.append(a, b, t);
    list.append(li);
  }
  card.append(list);

  const hintsBox = h('div', 'pz-hints');
  let shown = 0;
  const hintBtn = h('button', 'pz-btn pz-btn-ghost', `Show a hint (0/${spec.hints.length})`);
  hintBtn.type = 'button';
  hintBtn.addEventListener('click', () => {
    if (shown >= spec.hints.length) return;
    hintsBox.append(h('p', 'pz-hint-line', `Hint ${shown + 1}: ${spec.hints[shown]}`));
    shown++;
    hintBtn.textContent = `Show a hint (${shown}/${spec.hints.length})`;
    if (shown >= spec.hints.length) hintBtn.disabled = true;
  });

  const submit = h('button', 'pz-btn pz-btn-primary', 'Submit differences');
  submit.type = 'button';
  submit.addEventListener('click', async () => {
    submit.disabled = true;
    status.className = 'pz-status';
    status.textContent = 'Checking...';
    try {
      const r = await onSubmit([...marked].sort((x, y) => x - y));
      status.className = `pz-status ${r.correct ? 'pz-ok' : 'pz-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'Every difference found.' : 'Not quite.');
    } catch {
      status.className = 'pz-status pz-bad';
      status.textContent = 'Could not check that. Try again.';
    } finally { submit.disabled = false; }
  });
  card.append(submit, status, hintBtn, hintsBox);
  root.append(card);
}
