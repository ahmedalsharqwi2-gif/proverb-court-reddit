// @ts-nocheck: vendored generator, checked by tools/test-procedural.ts instead
import { Rng } from './core.ts';
import { assemble } from './assemble.ts';
import type { Built, Proverb } from './assemble.ts';
import * as t1 from './t1.ts';
import * as t2 from './t2.ts';
import * as t3 from './t3.ts';
import * as t4 from './t4.ts';
import * as t5 from './t5.ts';
import * as t6 from './t6.ts';
import * as t7 from './t7.ts';
import * as t8 from './t8.ts';
import * as t9 from './t9.ts';
import * as t10 from './t10.ts';
import { generateCipherCase } from './t11.ts';
export const TEMPLATES: Record<string, { build: (r: Rng) => any }> = { 'means-presence': t1, 'timeline-window': t2, 'trace-match': t3, 'arrival-order': t4, 'ledger-sum': t5, 'means-presence-2': t6, 'timeline-window-2': t7, 'arrival-order-2': t8, 'backdated-record': t9, 'overheard-access': t10 };
/** Template 11 (coded-tally) builds and assembles itself: generate() delegates to it. */
const CIPHER_TEMPLATE = 'coded-tally';
export type GenResult = { built?: Built; attempts: number; rejects: string[] };
/** Deterministic: the same (template, seed) always returns the same case. Tries derived sub-seeds until the validator accepts. */
export function generate(template: string, seed: string, proverbs: Proverb[]): GenResult {
  if (template === CIPHER_TEMPLATE) {
    const g = generateCipherCase(seed, proverbs);
    return g ? { built: { c: g.c as Built['c'], stats: g.stats }, attempts: 1, rejects: [] } : { attempts: 80, rejects: ['cipher-template-null'] };
  }
  const rejects: string[] = [];
  for (let k = 0; k < 80; k++) {
    const sub = `${template}:${seed}:${k}`;
    const rng = new Rng(sub);
    const spec = TEMPLATES[template].build(rng);
    if (!spec) { rejects.push('template-null'); continue; }
    const r = assemble(spec, rng, `gen-${template}-${seed}`, proverbs);
    if (r.built) return { built: r.built, attempts: k + 1, rejects };
    rejects.push(r.reject ?? '?');
  }
  return { attempts: 80, rejects };
}
