export type Result = { correct: boolean; message?: string; detail?: string };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
export function btn(cls: string, text: string, label?: string): HTMLButtonElement {
  const b = h('button', `pz-btn ${cls}`, text);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  return b;
}
export function statusLine(): HTMLElement {
  const s = h('p', 'pz-status');
  s.setAttribute('role', 'status');
  s.setAttribute('aria-live', 'polite');
  return s;
}
export function hintBlock(hints: string[]): HTMLElement[] {
  const box = h('div', 'pz-hints');
  let shown = 0;
  const b = btn('pz-btn-ghost', `Show a hint (0/${hints.length})`);
  b.addEventListener('click', () => {
    if (shown >= hints.length) return;
    box.append(h('p', 'pz-hint-line', `Hint ${shown + 1}: ${hints[shown]}`));
    shown++;
    b.textContent = `Show a hint (${shown}/${hints.length})`;
    if (shown >= hints.length) b.disabled = true;
  });
  return [b, box];
}
/** Wires a submit button to the status line. Shows the server message, and the detail when solved. */
export function wireSubmit(submit: HTMLButtonElement, status: HTMLElement, get: () => unknown, onSubmit: (a: never) => Promise<Result>, okText: string, badText: string): void {
  submit.addEventListener('click', async () => {
    submit.disabled = true;
    status.className = 'pz-status';
    status.textContent = 'Checking...';
    try {
      const r = await onSubmit(get() as never);
      status.className = `pz-status ${r.correct ? 'pz-ok' : 'pz-bad'}`;
      status.textContent = r.message ?? (r.correct ? okText : badText);
      if (r.correct && r.detail) { status.append(h('span', 'pz-detail', r.detail)); }
    } catch {
      status.className = 'pz-status pz-bad';
      status.textContent = 'Could not check that. Try again.';
    } finally { submit.disabled = false; }
  });
}
