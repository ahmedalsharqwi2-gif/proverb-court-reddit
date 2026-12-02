/** Server-only. Loads the three answer files and registers them with the shared checker. Never import from client code. */
import docs from './docs.json' with { type: 'json' };
import marks from './marks.json' with { type: 'json' };
import seals from './seals.json' with { type: 'json' };
import { setSpecs } from '../../../shared/puzzles-v3b.ts';

setSpecs({ docs, marks, seals } as never);
export { publicSpec, check } from '../../../shared/puzzles-v3b.ts';
