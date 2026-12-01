// Strips types from the puzzle client modules into tools/puzzle-demo-dist/ so a browser can load them. Dev helper, no dependencies.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
mkdirSync(new URL('./puzzle-demo-dist/', import.meta.url), { recursive: true });
for (const f of ['lock', 'compare', 'timeline']) {
  const src = readFileSync(new URL(`../src/client/puzzles/${f}.ts`, import.meta.url), 'utf8');
  writeFileSync(new URL(`./puzzle-demo-dist/${f}.js`, import.meta.url), stripTypeScriptTypes(src));
}
console.log('built');
