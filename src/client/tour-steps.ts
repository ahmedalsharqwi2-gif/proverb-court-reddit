export { TOUR_STEPS, TOUR_KEY } from '../shared/tour-data';
import { TOUR_KEY } from '../shared/tour-data';

export function tourSeen(): boolean {
  try { return localStorage.getItem(TOUR_KEY) === '1' || sessionStorage.getItem(TOUR_KEY) === '1'; } catch { return false; }
}
export function markTourSeen(): void {
  try { localStorage.setItem(TOUR_KEY, '1'); sessionStorage.setItem(TOUR_KEY, '1'); } catch { /* storage blocked */ }
}
