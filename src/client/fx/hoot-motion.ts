import { MOOD_CLASS, feelingAllowed, isFeeling, newFeelingClock, MOOD_POSES, REACTIONS, REGRET_ENDING_POSE, blinkDelay, idleGestureDelay, isMood, pickIdleGesture, poseSrc, MOODS } from './hoot-moods.ts';
import type { HootMood, HootReaction } from './hoot-moods.ts';
export type { HootMood, HootReaction } from './hoot-moods.ts';

/** Hoot motion API. `el` is a `.hoot-sprite` wrapper (from hootSprite()) or the `.hoot-img` itself.
 *  All motion is CSS. Under prefers-reduced-motion the pose still swaps (state stays readable) but nothing moves. */
const reducedMq = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type St = { base: string; mood: HootMood; timers: number[]; life: boolean; reactT?: number; swapT?: number; clock: ReturnType<typeof newFeelingClock> };
const state = new WeakMap<HTMLElement, St>();
const imgOf = (el: HTMLElement): HTMLImageElement | null => (el instanceof HTMLImageElement ? el : el.querySelector('img.hoot-img'));
function st(el: HTMLElement): St | null {
  const img = imgOf(el); if (!img) return null;
  let s = state.get(el);
  if (!s) { s = { base: img.getAttribute('src') ?? '', mood: 'idle', timers: [], life: false, clock: newFeelingClock() }; state.set(el, s); img.classList.add('hm'); }
  return s;
}
const setSrc = (img: HTMLImageElement, pose: string): void => { const src = poseSrc(pose); if (img.getAttribute('src') !== src) img.setAttribute('src', src); };

/** Swap Hoot to a mood: pose swap plus that mood's motion. 'idle' returns to the pose he started with. */
export function hootMood(el: HTMLElement, mood: HootMood, opts: { endingArt?: boolean } = {}): void {
  if (!isMood(mood)) return;
  const s = st(el); const img = imgOf(el); if (!s || !img) return;
  for (const m of MOODS) img.classList.remove(MOOD_CLASS[m]);
  s.mood = mood;
  if (mood === 'idle') img.setAttribute('src', s.base);
  else setSrc(img, mood === 'regret' && opts.endingArt ? REGRET_ENDING_POSE : MOOD_POSES[mood]);
  img.classList.add(MOOD_CLASS[mood]);
  img.dataset.mood = mood;
}
export const hootMoodOf = (el: HTMLElement): HootMood => state.get(el)?.mood ?? 'idle';

/** One short, fixed reaction (same one every time, whatever the player marked). Returns to the current mood after. */
export function hootReact(el: HTMLElement, what: HootReaction, now: number = Date.now()): boolean {
  const s = st(el); const img = imgOf(el); if (!s || !img || !(what in REACTIONS)) return false;
  // Narrative feelings have a cooldown so repeated triggers never make Hoot twitch. Neutral reactions do not.
  if (isFeeling(what) && !feelingAllowed(s.clock, what, now)) return false;
  const r = REACTIONS[what];
  window.clearTimeout(s.reactT); window.clearTimeout(s.swapT);
  for (const k of Object.values(REACTIONS)) img.classList.remove(k.cls);
  void img.offsetWidth; // restart animation
  img.classList.add(r.cls);
  const restore = s.mood === 'idle' ? s.base : poseSrc(s.mood === 'regret' && img.getAttribute('src')?.includes('regretful') ? REGRET_ENDING_POSE : MOOD_POSES[s.mood]);
  if (r.pose && (s.mood === 'idle' || isFeeling(what))) { setSrc(img, r.pose); s.swapT = window.setTimeout(() => img.setAttribute('src', restore), reducedMq() ? 1200 : r.ms); }
  s.reactT = window.setTimeout(() => img.classList.remove(r.cls), r.ms);
  img.dataset.react = what;
  return true;
}
/** Star mark placed or removed on a clue. Not tied to correctness. */
export const hootOnStar = (el: HTMLElement): void => { hootReact(el, "star"); };
/** Player opened a Thorne evidence item. Not tied to what it says. */
export const hootOnThorne = (el: HTMLElement): void => { hootReact(el, "thorne"); };

/** Start idle life: random blinks, head tilts and wing gestures. Returns a stop function. Does nothing under reduced motion. */
export function hootLife(el: HTMLElement, rnd: () => number = Math.random): () => void {
  const s = st(el); const img = imgOf(el); if (!s || !img) return () => undefined;
  if (s.life) return () => undefined;
  s.life = true;
  img.classList.add('hm-live');
  const stop = (): void => { s.life = false; img.classList.remove('hm-live', 'hm-blink'); s.timers.forEach((t) => window.clearTimeout(t)); s.timers = []; };
  if (reducedMq()) return stop;
  const blink = (): void => {
    if (!s.life) return;
    img.classList.add('hm-blink'); s.timers.push(window.setTimeout(() => img.classList.remove('hm-blink'), 160));
    s.timers.push(window.setTimeout(blink, blinkDelay(rnd())));
  };
  const gesture = (): void => {
    if (!s.life) return;
    if (s.mood === 'idle' && !document.hidden) hootReact(el, pickIdleGesture(rnd()));
    s.timers.push(window.setTimeout(gesture, idleGestureDelay(rnd())));
  };
  s.timers.push(window.setTimeout(blink, blinkDelay(rnd())), window.setTimeout(gesture, idleGestureDelay(rnd())));
  return stop;
}
