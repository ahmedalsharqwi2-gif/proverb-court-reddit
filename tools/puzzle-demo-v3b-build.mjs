// Builds the mock demo for puzzles 3, 5, 6 into tools/puzzle-demo-v3b-dist/. No dependencies.
// The demo uses the real shared check() and the real key files, with no server. Open tools/puzzle-demo-v3b.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const out = new URL('./puzzle-demo-v3b-dist/', import.meta.url);
mkdirSync(out, { recursive: true });
const fix = (s) => s.replace(/from '(\.[^']+?)(\.ts)?'/g, (_m, p) => `from '${p}.js'`);
const strip = (rel, name) => writeFileSync(new URL(name, out), fix(stripTypeScriptTypes(readFileSync(new URL(rel, import.meta.url), 'utf8'))));
strip('../src/shared/puzzles.ts', 'puzzles.js');
strip('../src/shared/puzzles-v3b.ts', 'puzzles-v3b.js');
for (const f of ['v3b-common', 'docs', 'marks', 'seals']) strip(`../src/client/puzzles/${f}.ts`, `${f}.js`);
const j = (k) => readFileSync(new URL(`../src/server/mystery/puzzles-v3/${k}.json`, import.meta.url), 'utf8');
writeFileSync(new URL('specs.js', out), `export const specs = { docs: ${j('docs')}, marks: ${j('marks')}, seals: ${j('seals')} };\n`);
console.log('built');
