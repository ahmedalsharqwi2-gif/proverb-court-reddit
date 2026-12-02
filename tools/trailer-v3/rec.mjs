// Local recorder: headless Chrome over CDP, screencast frames -> jpg sequence + timing file. Real game code, scripted real clicks.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function launch(port = 9555, w = 430, h = 900) {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/rec-chrome-${port}`, 'about:blank'], { stdio: 'ignore' });
  let ws; let id = 0; const pending = new Map(); const listeners = [];
  for (let i = 0; i < 60 && !ws; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
      ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } else if (d.method) listeners.forEach((l) => l(d)); };
    } catch { ws = undefined; await sleep(200); }
  }
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1.5, mobile: true });
  let frames = []; let dir = null;
  listeners.push(async (d) => { if (d.method === 'Page.screencastFrame') { if (dir) { const n = frames.length; frames.push({ t: d.params.metadata.timestamp, f: `f${String(n).padStart(5, '0')}.jpg` }); writeFileSync(`${dir}/f${String(n).padStart(5, '0')}.jpg`, Buffer.from(d.params.data, 'base64')); } send('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {}); } });
  const api = {
    send, ev, sleep, chrome,
    async start(d) { dir = d; rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); frames = []; await send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: 645, maxHeight: 1350 }); },
    async stop() { await send('Page.stopScreencast'); const d = dir; dir = null; const out = frames.map((x, i) => `file '${x.f}'\nduration ${(i + 1 < frames.length ? Math.max(0.01, frames[i + 1].t - x.t) : 0.5).toFixed(4)}`).join('\n') + `\nfile '${frames[frames.length - 1].f}'\n`; writeFileSync(`${d}/list.txt`, out); return frames.length; },
    nav: async (url) => { await send('Page.navigate', { url }); await sleep(900); },
    buttons: () => ev(`[...document.querySelectorAll('button,[role=button],a')].filter(e=>e.offsetParent&&e.getBoundingClientRect().width>0).map(e=>(e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,50)).filter(Boolean).join(' | ')`),
    text: () => ev(`document.body.innerText.replace(/\\s+/g,' ').slice(0,700)`),
    click: (txt, sel = 'button,[role=button],a') => ev(`(()=>{let t=${JSON.stringify(txt)};const ex=t[0]==='=';if(ex)t=t.slice(1);const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent&&x.getBoundingClientRect().width>0).find(x=>{const v=(x.textContent||'').trim().replace(/\\s+/g,' ');return ex?v===t:v.toLowerCase().includes(t.toLowerCase())});if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()`),
    async shot(path) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(path, Buffer.from(r.data, 'base64')); },
    close() { try { chrome.kill(); } catch {} },
  };
  return api;
}
export const clickNth = (b, txt, n = 0, sel = 'button') => b.ev(`(()=>{const t=${JSON.stringify(txt)};const es=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent&&x.getBoundingClientRect().width>0&&(x.textContent||'').trim()===t);const e=es[${n}];if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()`);
