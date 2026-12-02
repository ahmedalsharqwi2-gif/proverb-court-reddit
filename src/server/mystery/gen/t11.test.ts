import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentProblems } from './core.ts';
import { generateCipherCase } from './t11.ts';
import { inspect, newSession, solveCipher, validateCase } from '../engine.ts';

const SEEDS = 200;
test(`coded-tally: ${SEEDS} seeds valid under the engine validateCase, cipher solves, deterministic, varied`, () => {
  const motives = new Set<string>(), combos = new Set<string>(), tables = new Set<string>(), plains = new Set<string>(), roles = new Set<string>();
  let made = 0, skipped = 0;
  for (let i = 0; i < SEEDS; i++) {
    const g = generateCipherCase(`v${i}`);
    if (!g) { skipped++; continue; }
    made++;
    const { c, spec } = g;
    assert.deepEqual(validateCase(c), [], `v${i} engine validateCase`);
    assert.deepEqual(contentProblems(c, spec.culpritName, spec.secrets), [], `v${i} content`);
    assert.equal(JSON.stringify(generateCipherCase(`v${i}`)!.c), JSON.stringify(c), `v${i} deterministic`);
    // the cipher is a side check: nothing decisive or paired may depend on it, and the plaintext must not name the culprit
    assert.ok(!c.cipher.plaintext.includes(spec.culpritName.toUpperCase()), 'plaintext names the culprit');
    assert.ok(!c.solution.decisive.includes('e:keysigns'), 'key evidence is decisive');
    for (const k of c.solution.contradictions) for (const p of k.pairs) assert.ok(!p.includes('e:keysigns'), 'key evidence in a pair');
    // server-side solve: blocked before the evidence is inspected, rejects wrong text, accepts the right text
    let s: any = newSession(c);
    assert.equal(solveCipher(c, s, c.cipher.plaintext).ok, false, 'must inspect first');
    s = (inspect(c, s, 'keysigns') as any).session;
    assert.equal(solveCipher(c, s, 'WRONG WORDS HERE').ok, false);
    assert.equal(solveCipher(c, s, `  ${c.cipher.plaintext.toLowerCase().replace(/ /g, '   ')} `).ok, true, 'normalised typed answer');
    const culp = spec.characters.find((x: any) => x.id === c.solution.verdictId);
    const dec = [...new Set(c.solution.decisive.map((r: string) => (r.startsWith('q:') ? 'testimony' : c.evidence.find((e: any) => e.id === r.slice(2)).kind)))].sort().join('+');
    motives.add(spec.meta.motive); combos.add(`${culp.role}|${spec.meta.motive}|${dec}`); roles.add(culp.role);
    tables.add(JSON.stringify(c.cipher.table)); plains.add(c.cipher.plaintext);
  }
  console.log(JSON.stringify({ template: 'coded-tally', seeds: SEEDS, made, skipped, distinctMotives: motives.size, distinctDecisiveCombos: combos.size, distinctCipherTables: tables.size, distinctPlaintexts: plains.size, distinctCulpritRoles: roles.size }));
  assert.ok(made >= SEEDS * 0.9, `made ${made}`);
});
