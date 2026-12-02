// Strips types from the deduction board modules into tools/deduction-demo-dist/ so a browser can load them. Dev helper, no dependencies.
// Usage: node tools/deduction-demo-build.mjs   then serve the repo root and open tools/deduction-demo.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const out = new URL('./deduction-demo-dist/', import.meta.url);
mkdirSync(out, { recursive: true });
const files = { 'shared/deduction': 'deduction', 'shared/deduction-scoring': 'deduction-scoring', 'client/deduction/deduction': 'component' };
const names = { './deduction.ts': './deduction.js', './mystery-types.ts': './mystery-types.js', '../../shared/deduction.ts': './deduction.js', '../../shared/deduction-scoring.ts': './deduction-scoring.js', './deduction.css': './deduction.css' };
for (const [src, dst] of Object.entries(files)) {
  let code = stripTypeScriptTypes(readFileSync(new URL(`../src/${src}.ts`, import.meta.url), 'utf8'));
  code = code.replace(/import '\.\/deduction\.css';\n/, ''); // the demo page links the stylesheet directly
  for (const [a, b] of Object.entries(names)) code = code.split(`'${a}'`).join(`'${b}'`);
  writeFileSync(new URL(`${dst}.js`, out), code);
}
console.log('built');
