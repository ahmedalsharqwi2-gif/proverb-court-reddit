// @ts-nocheck: vendored generator, checked by tools/test-procedural.ts instead
import { Rng } from './core.ts';
import { assemble } from './assemble.ts';
import type { Built, Proverb } from './assemble.ts';
import * as t1 from './t1.ts';
import * as t2 from './t2.ts';
import * as t3 from './t3.ts';
import * as t4 from './t4.ts';
import * as t5 from './t5.ts';
export const TEMPLATES: Record<string, { build: (r: Rng) => any }> = { 'means-presence': t1, 'timeline-window': t2, 'trace-match': t3, 'arrival-order': t4, 'ledger-sum': t5 };
export type GenResult = { built?: Built; attempts: number; rejects: string[] };
/** Deterministic: the same (template, seed) always returns the same case. Tries derived sub-seeds until the validator accepts. */
export function generate(template: string, seed: string, proverbs: Proverb[]): GenResult {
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
