// Strips types from the V3 puzzle modules into tools/puzzle-v3-dist/ for the demo page. Dev helper, no dependencies.
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const out = new URL('./puzzle-v3-dist/', import.meta.url);
mkdirSync(out, { recursive: true });
const strip = (from, to, fix = (s) => s) => writeFileSync(new URL(to, out), fix(stripTypeScriptTypes(readFileSync(new URL(from, import.meta.url), 'utf8'))));
const js = (s) => s.replace(/from '(\.[^']*?)'/g, (m, p) => `from '${p.replace(/^\.\.\/\.\.\/shared\//, './').replace(/^\.\//, './')}${p.endsWith('.js') ? '' : '.js'}'`);
for (const f of ['v3-util', 'scale', 'inn', 'confront']) strip(`../src/client/puzzles/${f}.ts`, `${f}.js`, js);
strip('../src/shared/puzzles-v3.ts', 'puzzles-v3.js');
for (const k of ['scale', 'inn', 'confront']) cpSync(new URL(`../src/server/mystery/puzzles-v3/${k}.json`, import.meta.url), new URL(`key-${k}.json`, out));
cpSync(new URL('../src/client/public/art/puzzles-v3/', import.meta.url), new URL('art/', out), { recursive: true });
console.log('built');
