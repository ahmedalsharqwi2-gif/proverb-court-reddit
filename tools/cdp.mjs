// Dev harness (not shipped): minimal Chrome DevTools driver using Node's built-in WebSocket. No dependencies.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
export async function launch({ w = 390, h = 844, port = 9333, mobile = true } = {}) {
  const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.length) break; } catch {} await new Promise((r) => setTimeout(r, 150)); }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map(); const listeners = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else listeners.forEach((f) => f(d)); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  const api = {
    send, on: (f) => listeners.push(f),
    async goto(url, wait = 1200) { await send('Page.navigate', { url }); await new Promise((r) => setTimeout(r, wait)); },
    async eval(expr) { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; },
    async shot(path) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(path, Buffer.from(r.result.data, 'base64')); },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    close() { try { ws.close(); } catch {} ch.kill(); },
  };
  return api;
}
