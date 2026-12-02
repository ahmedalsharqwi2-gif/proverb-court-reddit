// Builds the mock demo for the case 8 reconstruction board into tools/puzzle-demo-v3c-dist/. No dependencies.
// The demo uses the real shared check() and the real key file, with no server. Open tools/puzzle-demo-v3c.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const out = new URL('./puzzle-demo-v3c-dist/', import.meta.url);
mkdirSync(out, { recursive: true });
const fix = (s) => s.replace(/from '(\.[^']+?)(\.ts)?'/g, (_m, p) => `from '${p}.js'`);
const strip = (rel, name) => writeFileSync(new URL(name, out), fix(stripTypeScriptTypes(readFileSync(new URL(rel, import.meta.url), 'utf8'))));
strip('../src/shared/puzzles.ts', 'puzzles.js');
strip('../src/shared/puzzles-v3c.ts', 'puzzles-v3c.js');
for (const f of ['v3b-common', 'board']) strip(`../src/client/puzzles/${f}.ts`, `${f}.js`);
strip('../src/client/ev-art.ts', 'ev-art.js');
strip('../src/client/ev-art-svg.ts', 'ev-art-svg.js');
// board.ts imports '../ev-art' (one level up); the dist is flat, so point it at the sibling file.
const bp = new URL('board.js', out);
writeFileSync(bp, readFileSync(bp, 'utf8').replace("from '../ev-art.js'", "from './ev-art.js'"));
const j = readFileSync(new URL('../src/server/mystery/puzzles-v3/board.json', import.meta.url), 'utf8');
writeFileSync(new URL('specs.js', out), `export const specs = { board: ${j} };\n`);
console.log('built');
