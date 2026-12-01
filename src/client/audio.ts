/** Optional original sound effects. Persistent mute, autoplay-safe (starts only after a user gesture). */
type Name = 'doors' | 'flip' | 'gavel' | 'correct' | 'incorrect' | 'achievement' | 'stamp' | 'paper';
const KEY = 'dv.sound';
type Pref = { sfx: boolean; ambient: boolean };
let pref: Pref = { sfx: true, ambient: false };
try { const raw = localStorage.getItem(KEY); if (raw) pref = { ...pref, ...(JSON.parse(raw) as Partial<Pref>) }; } catch { /* storage may be blocked in the webview */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch { /* ignore */ } };
const cache = new Map<string, HTMLAudioElement>();
let unlocked = false;
let amb: HTMLAudioElement | null = null;
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function get(name: string): HTMLAudioElement {
  let a = cache.get(name);
  if (!a) { a = new Audio(`/sfx/${name}.ogg`); a.preload = 'auto'; cache.set(name, a); }
  return a;
}
export function unlock(): void {
  if (unlocked) return;
  unlocked = true;
  if (pref.ambient) startAmbient();
}
if (typeof document !== 'undefined') {
  const once = () => { unlock(); document.removeEventListener('pointerdown', once); document.removeEventListener('keydown', once); };
  document.addEventListener('pointerdown', once); document.addEventListener('keydown', once);
}
export function play(name: Name): void {
  if (!pref.sfx || !unlocked) return;
  try { const a = get(name).cloneNode(true) as HTMLAudioElement; a.volume = 0.8; void a.play().catch(() => { /* autoplay blocked */ }); } catch { /* ignore */ }
}
function startAmbient(): void {
  if (!pref.sfx || !pref.ambient || !unlocked) return;
  amb ??= Object.assign(new Audio('/sfx/ambient.ogg'), { loop: true, volume: 0.18 });
  void amb.play().catch(() => { /* blocked */ });
}
export const isMuted = (): boolean => !pref.sfx;
export const ambientOn = (): boolean => pref.ambient && pref.sfx;
export function setMuted(m: boolean): void { pref.sfx = !m; save(); if (m) amb?.pause(); else startAmbient(); }
export function setAmbient(on: boolean): void { pref.ambient = on; save(); if (on) startAmbient(); else amb?.pause(); }
export const reducedMotion = reduced;
