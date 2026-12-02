// Local render harness for the Hoot confession (NOT shipped). Stubs the hoot API in memory.
// Usage: node tools/hoot-confession-demo.mjs  -> http://localhost:8766/?beat=7&pick=hoot_time&confirm=1&e5=1
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
const { buildSync } = createRequire(import.meta.url)(process.cwd() + '/node_modules/@devvit/build-pack/node_modules/esbuild/lib/main.js');
const out = buildSync({ entryPoints: ['src/client/hoot/confession.ts'], bundle: true, format: 'iife', globalName: 'HC', write: false }).outputFiles[0].text;
const content = readFileSync('src/server/mystery/hoot/content.json', 'utf8');
const css = readFileSync('src/client/hoot/hoot.css', 'utf8');
let choice = null; const posts = [];
const page = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#000}${css}</style><div id=r></div><script>${out}</script><script>
const q=new URLSearchParams(location.search);const root=document.getElementById('r');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const st=await (await fetch('/api/campaign/hoot/state')).json();const c=await (await fetch('/api/campaign/hoot/content')).json();
if(q.get('e5')){HC.mountEndingE5(root,c,{...st,choice:q.get('e5'),endingE5Available:true});return;}
HC.mountConfession(root,c,st);
const n=+(q.get('beat')||1);for(let i=1;i<n;i++){await wait(+(q.get("gap")||30));const b=root.querySelector('.hc-actions .hc-btn');if(b)b.click();}
if(q.get('pick')){await wait(50);root.querySelector('[data-flag="'+q.get('pick')+'"]').click();if(q.get('confirm')==='2'){await wait(50);root.querySelector('.hc-dialog .hc-btn:not(.hc-ghost)').click();}}
})();</script>`;
const types = { '.webp': 'image/webp', '.png': 'image/png' };
createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page); return; }
  if (u.pathname === '/api/campaign/hoot/content') { res.end(content); return; }
  if (u.pathname === '/api/campaign/hoot/state') { res.end(JSON.stringify({ seenHints: [], choice, achievements: [], confessionAvailable: true, endingE5Available: !!choice })); return; }
  if (u.pathname === '/api/campaign/hoot/choice') { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { const { optionId } = JSON.parse(b); posts.push(optionId); if (choice) { res.end('{"ok":false}'); return; } choice = optionId; res.end(JSON.stringify({ ok: true, choice })); }); return; }
  if (u.pathname === '/dev/posts') { res.end(JSON.stringify(posts)); return; }
  const f = join('src/client/public', u.pathname);
  if (existsSync(f)) { res.writeHead(200, { 'Content-Type': types[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f)); } else { res.writeHead(404); res.end('nf'); }
}).listen(8766, () => console.log('hoot demo on 8766'));
