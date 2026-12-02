// Screenshots + audit of the deduction demo at 360 and 390 px, headless Chrome over CDP.
// Usage: node tools/deduction-demo-build.mjs && (python3 -m http.server 8766 &) && node tools/deduction-shots.mjs [outDir]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = process.argv[2] ?? 'docs/deduction';
const BASE = 'http://localhost:8766/tools/deduction-demo.html';
const PORT = 9444; mkdirSync(OUT, { recursive: true });
const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/dd-chrome-${process.pid}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; let id = 0; const pending = new Map();
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
    ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } };
  } catch { ws = undefined; await sleep(200); }
}
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const click = (sel, text) => ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>!${JSON.stringify(text ?? '')}||x.textContent.includes(${JSON.stringify(text ?? '')}));if(!e)return false;e.click();return true})()`);
const audit = (w) => ev(`(()=>{const bad=[];for(const e of document.querySelectorAll('.dd button,.dd select,.dd input')){const r=e.getBoundingClientRect();if(r.width&&r.height&&(r.width<43.5||r.height<43.5))bad.push(e.className+':'+Math.round(r.width)+'x'+Math.round(r.height));}
  const tiny=[...document.querySelectorAll('.dd *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<12).map(e=>e.className);
  return {overflowX:document.documentElement.scrollWidth>${w},small:bad,tiny}})()`);
const results = {};
async function shot(w, name, steps = async () => {}, qs = '', rm = false) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: rm ? 'reduce' : 'no-preference' }] });
  await send('Page.navigate', { url: `${BASE}?${qs}` }); await sleep(700);
  await steps(); await sleep(250);
  const h = await ev('document.documentElement.scrollHeight');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: Math.min(h, 2400), deviceScaleFactor: 2, mobile: true }); await sleep(150);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}-${w}.png`, Buffer.from(data, 'base64'));
  results[`${name}-${w}`] = await audit(w);
  if (rm) results[`${name}-${w}`].transitionOnCard = await ev(`getComputedStyle(document.querySelector('.dd-btn')).transitionDuration`);
}
await send('Page.enable');
for (const w of [360, 390]) {
  await shot(w, 'desk-empty', async () => {}, '');
  await shot(w, 'desk-seeded', async () => {}, 'seed=1');
  await shot(w, 'desk-selected', async () => { await click('.dd-main', 'Where were you'); }, 'seed=1');
  await shot(w, 'pick-mode', async () => { await click('.dd-main', 'Who held the key'); await click('.dd-btn', 'Clashes with'); }, 'seed=1');
  await shot(w, 'links', async () => {}, 'seed=1&tab=links');
  await shot(w, 'timelines', async () => {}, 'seed=1&tab=time');
  await shot(w, 'ideas', async () => {}, 'seed=1&tab=ideas');
  await shot(w, 'hoot-hint', async () => { await click('.dd-hootbtn'); await sleep(300); }, 'seed=1&tab=ideas');
  await shot(w, 'sharp', async () => {}, 'seed=1&tier=sharp');
  await shot(w, 'reduced-motion', async () => { await click('.dd-main', 'Where were you'); }, 'seed=1', true);
}
writeFileSync(`${OUT}/audit.json`, JSON.stringify(results, null, 1));
console.log(JSON.stringify(results, null, 1));
ws.close(); chrome.kill();
