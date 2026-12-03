export { TOUR_STEPS, TOUR_KEY, PRACTICE, tourKeyFor } from '../shared/tour-data';
import { tourKeyFor } from '../shared/tour-data';

let player = '';
/** Call once the username is known so completion is saved per player. */
export function setTourPlayer(name: string): void { player = name; }
export function tourSeen(): boolean {
  try { return localStorage.getItem(tourKeyFor(player)) === '1'; } catch { return false; }
}
export function markTourSeen(): void {
  try { localStorage.setItem(tourKeyFor(player), '1'); } catch { /* storage blocked */ }
}
