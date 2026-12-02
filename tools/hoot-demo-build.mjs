// Strips types from the Hoot client modules into tools/hoot-demo-dist/ so a browser can load them.
// Dev helper, no dependencies. Run before opening tools/hoot-demo.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const out = new URL('./hoot-demo-dist/', import.meta.url);
mkdirSync(out, { recursive: true });
const strip = (rel) => stripTypeScriptTypes(readFileSync(new URL(rel, import.meta.url), 'utf8'));

writeFileSync(new URL('./model.js', out), strip('../src/client/hoot/model.ts'));
writeFileSync(new URL('./audio.js', out), strip('../src/client/audio.ts'));
for (const f of ['achievements', 'ending']) {
  const js = strip(`../src/client/hoot/${f}.ts`)
    .replace("import './achievements.css';\n", '')
    .replaceAll("from '../audio'", "from './audio.js'")
    .replaceAll("from './model'", "from './model.js'");
  writeFileSync(new URL(`./${f}.js`, out), js);
}
console.log('built');
