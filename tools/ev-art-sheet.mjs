// Writes a contact sheet HTML of every SVG evidence prop: node --experimental-strip-types --no-warnings=ExperimentalWarning tools/ev-art-sheet.mjs out.html
import { writeFileSync } from 'node:fs';
import { evSvg, EV_SVG_IDS } from '../src/client/ev-art-svg.ts';
const cells = EV_SVG_IDS.map((id) => `<figure><div>${evSvg(id).replace('width="128" height="128"', 'width="150" height="150"')}</div><figcaption>${id}</figcaption></figure>`).join('');
writeFileSync(process.argv[2] || 'ev-art-sheet.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#2a0f16;font:12px Georgia,serif;color:#e9d6a6}main{display:grid;grid-template-columns:repeat(8,160px);gap:6px;padding:10px}figure{margin:0;text-align:center}div{background:#4a1019;border:1px solid #c9a24b;border-radius:8px;padding:4px}</style><main>${cells}</main>`);
