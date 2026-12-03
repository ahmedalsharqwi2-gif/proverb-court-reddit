                                                           

                                 
                                                     

function h                                       (tag   , cls         , text         )                           {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Ordered list with Move up / Move down buttons. Answer = event ids, earliest first. */
export function mount(root             , spec            , onSubmit                                       )       {
  root.textContent = '';
  const card = h('section', 'pz pz-timeline');
  card.setAttribute('aria-label', 'Timeline puzzle');
  card.append(h('h3', 'pz-title', 'Put the events in order'), h('p', 'pz-hint', 'Earliest at the top. Use the arrow buttons to move an event.'));

  let items = spec.events.map((e) => ({ ...e }));
  const list = h('ol', 'pz-events');
  const status = h('p', 'pz-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const render = (focusId         , focusDir                ) => {
    list.textContent = '';
    items.forEach((it, i) => {
      const li = h('li', 'pz-event');
      li.append(h('span', 'pz-num', String(i + 1)), h('span', 'pz-text', it.text));
      const ctr = h('div', 'pz-move');
      const up = h('button', 'pz-btn pz-mv', 'Move up');
      up.type = 'button';
      up.setAttribute('aria-label', `Move up: ${it.text}`);
      up.disabled = i === 0;
      const dn = h('button', 'pz-btn pz-mv', 'Move down');
      dn.type = 'button';
      dn.setAttribute('aria-label', `Move down: ${it.text}`);
      dn.disabled = i === items.length - 1;
      const move = (d        , dir               ) => {
        const j = i + d;
        [items[i], items[j]] = [items[j] , items[i] ];
        status.className = 'pz-status';
        status.textContent = `Moved to position ${j + 1} of ${items.length}.`;
        render(it.id, dir);
      };
      up.addEventListener('click', () => move(-1, 'up'));
      dn.addEventListener('click', () => move(1, 'down'));
      ctr.append(up, dn);
      li.append(ctr);
      list.append(li);
      if (it.id === focusId) {
        const pref = focusDir === 'up' ? up : dn;
        (pref.disabled ? (focusDir === 'up' ? dn : up) : pref).focus();
      }
    });
  };
  render();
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

  const submit = h('button', 'pz-btn pz-btn-primary', 'Submit this order');
  submit.type = 'button';
  submit.addEventListener('click', async () => {
    submit.disabled = true;
    status.className = 'pz-status';
    status.textContent = 'Checking...';
    try {
      const r = await onSubmit(items.map((x) => x.id));
      status.className = `pz-status ${r.correct ? 'pz-ok' : 'pz-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'That is the right order.' : 'Something is out of order.');
    } catch {
      status.className = 'pz-status pz-bad';
      status.textContent = 'Could not check that. Try again.';
    } finally { submit.disabled = false; }
  });
  card.append(submit, status, hintBtn, hintsBox);
  root.append(card);
}
