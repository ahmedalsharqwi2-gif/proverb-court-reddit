/** Sound entry point for the game screens. Everything is synthesized in-engine by fx/sfx.ts (no audio files).
 *  Persistent mute (`dv.sound`), nothing plays before the player's first tap/key, ambience is opt-in, reduced-motion is respected. */
import { SFX_NAMES, ambienceFor, installGestureUnlock, playSfx, sfx } from './fx/sfx.ts';
import type { AmbienceId, DistrictId, SfxName } from './fx/sfx.ts';

export { SFX_NAMES, playSfx };
export type { AmbienceId, DistrictId, SfxName };

/** Names older screens still use, mapped onto the synthesized set. */
type Name = 'doors' | 'flip' | 'gavel' | 'correct' | 'incorrect' | 'achievement' | 'stamp' | 'paper';
const LEGACY: Record<Name, SfxName> = { doors: 'pageTurn', flip: 'pageTurn', paper: 'pageTurn', gavel: 'gavel', correct: 'evidenceFound', incorrect: 'balanceCreak', achievement: 'hootChirp', stamp: 'documentSnap' };

if (typeof document !== 'undefined') installGestureUnlock(document, sfx);

export function unlock(): void { sfx.unlock(); }
export function play(name: Name | SfxName): void { playSfx((LEGACY as Record<string, SfxName>)[name] ?? (name as SfxName)); }
export const isMuted = (): boolean => sfx.isMuted();
export const ambientOn = (): boolean => sfx.ambience.isOn();
export function setMuted(m: boolean): void { sfx.setMuted(m); }
export function setAmbient(on: boolean): void { sfx.ambience.setEnabled(on); }
/** Choose the district loop (a world district id or one of bazaar/harbor/archive/court). Audible only if the player enabled ambience. */
export function setDistrict(id: AmbienceId | DistrictId | null): void { if (id) sfx.ambience.start(ambienceFor(id)); else sfx.ambience.stop(); }
export const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
