// Lists every campaign evidence id as painted / SVG / none.
// Run: node --experimental-strip-types --no-warnings=ExperimentalWarning tools/audit-ev-art.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { EV_PROPS } from '../src/client/ev-art.ts';
import { EV_SVG_IDS } from '../src/client/ev-art-svg.ts';
const dir = new URL('../src/server/mystery/campaign/', import.meta.url);
const ids = new Map();
for (const f of readdirSync(dir).filter((n) => /^mystery-.*\.json$/.test(n))) {
  const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  for (const e of d.evidence) {
    if (!ids.has(e.id)) ids.set(e.id, []);
    ids.get(e.id).push(d.id);
  }
}
const svgSet = new Set(EV_SVG_IDS);
let none = 0;
for (const [id, cases] of [...ids].sort()) {
  const p = !!EV_PROPS[id], s = svgSet.has(id);
  const st = p && s ? 'painted+SVG' : p ? 'painted' : s ? 'SVG' : 'none';
  if (st === 'none') none++;
  console.log(id.padEnd(16), st.padEnd(12), cases.join(','));
}
console.log(`\n${ids.size} evidence ids, ${none} with no art`);
process.exit(none ? 1 : 0);
