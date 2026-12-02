/** Which Hoot hint lines a player may receive over the network. A line ships only when its moment
 *  has been reached: an intro once the case is available or solved, an outro once it is solved.
 *  After the finale everything ships (replay reads). The `replay` notes are documentation and never ship. */
import type { HootHintLine } from '../../../shared/hoot-types.ts';

export type StepStates = Record<string, 'done' | 'available' | 'locked' | string>;

export function visibleHints(lines: readonly HootHintLine[], states: StepStates, finaleDone: boolean): Omit<HootHintLine, 'replay'>[] {
  return lines
    .filter((h) => finaleDone || states[h.case] === 'done' || (h.where === 'intro' && states[h.case] === 'available'))
    .map(({ replay: _replay, ...rest }) => rest);
}
