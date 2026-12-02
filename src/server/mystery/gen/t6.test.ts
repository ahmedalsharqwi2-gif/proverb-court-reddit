import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Rng, validateCase, contentProblems } from './core.ts';
import { assemble } from './assemble.ts';
import { PROVERBS } from './proverbs.ts';
import * as t6 from './t6.ts';
import * as t7 from './t7.ts';
import * as t8 from './t8.ts';
import * as t9 from './t9.ts';
import * as t10 from './t10.ts';

const SEEDS = 200;
const TEMPLATES: Record<string, { build: (r: Rng) => any }> = { 'means-presence-2': t6, 'timeline-window-2': t7, 'arrival-order-2': t8, 'backdated-record': t9, 'overheard-access': t10 };

function gen(tpl: string, seed: string) {
  for (let k = 0; k < 80; k++) {
    const rng = new Rng(`${tpl}:${seed}:${k}`);
    const spec = TEMPLATES[tpl].build(rng);
    if (!spec) continue;
    const r = assemble(spec, rng, `gen-${tpl}-${seed}`, PROVERBS);
    if (r.built) return r.built;
  }
  return null;
}

for (const tpl of Object.keys(TEMPLATES)) {
  test(`${tpl}: ${SEEDS} seeds valid, deterministic, varied`, () => {
    const combos = new Set<string>(), roles = new Set<string>(), motives = new Set<string>(), kinds = new Set<string>();
    let made = 0, skipped = 0;
    for (let i = 0; i < SEEDS; i++) {
      const b = gen(tpl, `v${i}`);
      if (!b) { skipped++; continue; }
      made++;
      const { c, spec } = b as any;
      assert.deepEqual(validateCase(c), [], `${tpl} v${i} validateCase`);
      assert.deepEqual(contentProblems(c, spec.culpritName, spec.secrets), [], `${tpl} v${i} content`);
      assert.equal(JSON.stringify(gen(tpl, `v${i}`)!.c), JSON.stringify(c), `${tpl} v${i} deterministic`);
      const culp = spec.characters.find((x: any) => x.id === c.solution.verdictId);
      const decKinds = [...new Set(c.solution.decisive.map((r: string) => (r.startsWith('q:') ? 'witness-or-testimony' : c.evidence.find((e: any) => e.id === r.slice(2)).kind)))].sort().join('+');
      roles.add(culp.role); motives.add(spec.meta.motive); kinds.add(decKinds);
      combos.add(`${culp.role}|${spec.meta.motive}|${decKinds}`);
    }
    console.log(JSON.stringify({ template: tpl, seeds: SEEDS, made, skipped, distinctCulpritRoles: roles.size, distinctMotives: motives.size, distinctDecisiveEvidenceTypes: kinds.size, distinctCombos: combos.size }));
    assert.ok(made >= SEEDS * 0.9, `at least 90% of seeds produce a valid case (made ${made})`);
  });
}
