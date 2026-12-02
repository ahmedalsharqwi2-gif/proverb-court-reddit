export type Result = { correct: boolean; message?: string; detail?: unknown };
export type Submit = (answer: unknown) => Promise<Result>;
export type MountOptions = { assetBase?: string };
export const DEFAULT_ASSETS = 'art/puzzles-v3/';

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
export function btn(label: string, cls = '', aria?: string): HTMLButtonElement {
  const b = h('button', `pv3-btn ${cls}`.trim(), label);
  b.type = 'button';
  if (aria) b.setAttribute('aria-label', aria);
  return b;
}
export function img(src: string, cls: string): HTMLImageElement {
  const i = h('img', cls);
  i.src = src; i.alt = ''; i.decoding = 'async'; i.setAttribute('aria-hidden', 'true');
  return i;
}
export function statusEl(): HTMLParagraphElement {
  const s = h('p', 'pv3-status');
  s.setAttribute('role', 'status');
  s.setAttribute('aria-live', 'polite');
  return s;
}
export const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
