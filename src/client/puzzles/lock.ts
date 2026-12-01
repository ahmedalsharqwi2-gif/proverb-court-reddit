import type { LockPublic } from '../../shared/puzzles';

type PublicSpec = LockPublic;
type Result = { correct: boolean; message?: string };

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Number-stepper lock. Each digit has Up and Down buttons. Arrow keys also work on the digit. */
export function mount(root: HTMLElement, spec: PublicSpec, onSubmit: (answer: string) => Promise<Result>): void {
  root.textContent = '';
  const card = h('section', 'pz pz-lock');
  card.setAttribute('aria-label', `Lock puzzle: ${spec.hint}`);
  card.append(h('h3', 'pz-title', 'Combination lock'), h('p', 'pz-hint', spec.hint));

  const values: number[] = Array.from({ length: spec.digits }, () => 0);
  const shown: HTMLElement[] = [];
  const row = h('div', 'pz-digits');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Lock digits');
  const status = h('p', 'pz-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const set = (i: number, v: number) => {
    values[i] = (v + 10) % 10;
    shown[i]!.textContent = String(values[i]);
    shown[i]!.setAttribute('aria-label', `Digit ${i + 1} of ${spec.digits}: ${values[i]}`);
  };
  for (let i = 0; i < spec.digits; i++) {
    const col = h('div', 'pz-digit');
    const up = h('button', 'pz-btn pz-step', '\u25B2');
    up.type = 'button';
    up.setAttribute('aria-label', `Digit ${i + 1} up`);
    const val = h('div', 'pz-val', '0');
    val.tabIndex = 0;
    val.setAttribute('role', 'spinbutton');
    val.setAttribute('aria-valuemin', '0');
    val.setAttribute('aria-valuemax', '9');
    const down = h('button', 'pz-btn pz-step', '\u25BC');
    down.type = 'button';
    down.setAttribute('aria-label', `Digit ${i + 1} down`);
    shown.push(val);
    const bump = (d: number) => { set(i, values[i]! + d); val.setAttribute('aria-valuenow', String(values[i])); status.textContent = ''; };
    up.addEventListener('click', () => bump(1));
    down.addEventListener('click', () => bump(-1));
    val.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); bump(1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); bump(-1); }
      else if (/^[0-9]$/.test(e.key)) { e.preventDefault(); set(i, Number(e.key)); val.setAttribute('aria-valuenow', e.key); }
    });
    val.setAttribute('aria-valuenow', '0');
    set(i, 0);
    col.append(up, val, down);
    row.append(col);
  }
  card.append(row);

  const hintsBox = h('div', 'pz-hints');
  let hintsShown = 0;
  const hintBtn = h('button', 'pz-btn pz-btn-ghost', `Show a hint (0/${spec.hints.length})`);
  hintBtn.type = 'button';
  hintBtn.addEventListener('click', () => {
    if (hintsShown >= spec.hints.length) return;
    const p = h('p', 'pz-hint-line', `Hint ${hintsShown + 1}: ${spec.hints[hintsShown]}`);
    hintsBox.append(p);
    hintsShown++;
    hintBtn.textContent = `Show a hint (${hintsShown}/${spec.hints.length})`;
    if (hintsShown >= spec.hints.length) hintBtn.disabled = true;
  });

  const submit = h('button', 'pz-btn pz-btn-primary', 'Try this combination');
  submit.type = 'button';
  submit.addEventListener('click', async () => {
    submit.disabled = true;
    status.className = 'pz-status';
    status.textContent = 'Checking...';
    try {
      const r = await onSubmit(values.join(''));
      status.className = `pz-status ${r.correct ? 'pz-ok' : 'pz-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'The lock opens.' : 'It does not open.');
    } catch {
      status.className = 'pz-status pz-bad';
      status.textContent = 'Could not check that. Try again.';
    } finally { submit.disabled = false; }
  });
  card.append(submit, status, hintBtn, hintsBox);
  root.append(card);
}
