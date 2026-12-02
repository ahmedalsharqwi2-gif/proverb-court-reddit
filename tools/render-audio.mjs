// Render a named sequence of synthesized effects / ambience loops to a WAV, using OfflineAudioContext in headless Chrome.
// Usage: node tools/render-audio.mjs [--out out.wav] [--seq "pageTurn@0 gavel@1.5 amb:harbor@0+4"] [--rate 44100] [--seed 1]
//   name@SECONDS            play an effect (any name in SFX_NAMES) at that time
//   amb:ID@SECONDS+LENGTH   play the ambience loop (bazaar|harbor|archive|court) from SECONDS for LENGTH seconds
//   --seq sample            the built-in showcase: every effect in order, then each loop for 3 s
//   --calm                  render as if prefers-reduced-motion is on
// Needs: google-chrome (or CHROME=/path), and esbuild from node_modules. Nothing is downloaded.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = resolve(opt('--out', 'sfx-sample.wav'));
const rate = Number(opt('--rate', '44100'));
const seed = Number(opt('--seed', '1'));
const calm = args.includes('--calm');
const NAMES = ['pageTurn', 'weightClink', 'balanceCreak', 'balanceSettle', 'evidenceFound', 'documentSnap', 'confrontHold', 'confrontWaver', 'confrontCrack', 'gavel', 'hootChirp', 'revelation'];
const LOOPS = ['bazaar', 'harbor', 'archive', 'court'];
let seq = opt('--seq', 'sample');
if (seq === 'sample') {
  let t = 0.2; const parts = [];
  for (const n of NAMES) { parts.push(`${n}@${t.toFixed(2)}`); t += n === 'revelation' ? 3.6 : n.startsWith('confront') ? 2 : 1.4; }
  for (const l of LOOPS) { parts.push(`amb:${l}@${t.toFixed(2)}+3`); t += 3.2; }
  seq = parts.join(' ');
}
const items = seq.trim().split(/\s+/).map((tok) => {
  const m = /^(amb:)?([A-Za-z]+)@([\d.]+)(?:\+([\d.]+))?$/.exec(tok);
  if (!m) throw new Error(`bad token: ${tok}`);
  const amb = !!m[1]; const name = m[2];
  if (!(amb ? LOOPS : NAMES).includes(name)) throw new Error(`unknown ${amb ? 'loop' : 'effect'}: ${name}`);
  return { amb, name, at: Number(m[3]), len: m[4] ? Number(m[4]) : 0 };
});
const total = Math.max(...items.map((i) => i.at + (i.amb ? i.len : 3.5))) + 1.5;

const dir = mkdtempSync(join(tmpdir(), 'render-audio-'));
const entry = join(dir, 'entry.ts');
writeFileSync(entry, `import { RECIPES, AMBIENCE, setSynthRandom } from ${JSON.stringify(join(root, 'src/client/fx/sfx.ts'))};
(window as any).__render = async (items: any[], total: number, rate: number, seed: number, calm: boolean) => {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  setSynthRandom(rnd);
  const ctx = new OfflineAudioContext(1, Math.ceil(total * rate), rate);
  const master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
  for (const it of items) if (!it.amb) (RECIPES as any)[it.name](ctx, master, it.at, calm);
  for (const it of items) if (it.amb) {
    // timers do not run in an offline render: drive the loop's event timer from a virtual clock and show it that clock
    let now = it.at; const timers: Array<{ at: number; fn: () => void; dead?: boolean }> = [];
    const vctx = new Proxy(ctx, { get(t: any, k) { if (k === 'currentTime') return now; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, it.at); g.gain.linearRampToValueAtTime(0.8, it.at + 1.5); g.gain.setValueAtTime(0.8, it.at + it.len); g.gain.linearRampToValueAtTime(0.0001, it.at + it.len + 0.5); g.connect(master);
    const stops: Array<() => void> = [];
    const env = { rnd, makeContext: () => null, storage: null, clearTimer: (h: any) => { h.dead = true; }, setTimer: (fn: () => void, ms: number) => { const h = { at: now + ms / 1000, fn, dead: false }; timers.push(h); return h; } };
    (AMBIENCE as any)[it.name]({ ctx: vctx, out: g, env, calm, stops });
    while (true) { timers.sort((a, b) => a.at - b.at); const n = timers.shift(); if (!n || n.at > it.at + it.len) break; if (n.dead) continue; now = n.at; n.fn(); }
    // beds and drones were started at t=0 and run through the gain above, which keeps them silent until this loop's start and fades them out at its end
  }
  const buf = await ctx.startRendering();
  const d = buf.getChannelData(0); const n = d.length; const wav = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o: number, str: string) => { for (let i = 0; i < str.length; i++) wav.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); wav.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); w(36, 'data'); wav.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i]!)) * 32767, true);
  let bin = ''; const u = new Uint8Array(wav.buffer); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(bin);
};
`);
const bundle = await build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022' });
const js = bundle.outputFiles[0].text;
const page = `<!doctype html><meta charset=utf-8><script>${js.replace(/<\/script/g, '<\\/script')}</script><script>
(async()=>{try{const b64=await window.__render(${JSON.stringify(items)},${total},${rate},${seed},${calm});await fetch('/wav',{method:'POST',body:b64});}catch(e){await fetch('/err',{method:'POST',body:String(e&&e.stack||e)});}})();</script>`;

const done = new Promise((res, rej) => {
  const srv = createServer((rq, rs) => {
    if (rq.method === 'GET') { rs.setHeader('content-type', 'text/html'); rs.end(page); return; }
    let body = ''; rq.on('data', (c) => (body += c)); rq.on('end', () => { rs.end('ok'); if (rq.url === '/wav') res(body); else rej(new Error(body)); });
  }).listen(0, '127.0.0.1', () => {
    const port = srv.address().port;
    const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${join(dir, 'profile')}`, `http://127.0.0.1:${port}/`], { stdio: 'ignore' });
    chrome.on('error', rej);
    const kill = () => { chrome.kill('SIGKILL'); srv.close(); };
    done.then(kill, kill);
    setTimeout(() => rej(new Error('render timed out')), 110000);
  });
});
try {
  const b64 = await done;
  writeFileSync(out, Buffer.from(b64, 'base64'));
  console.log(`wrote ${out} (${total.toFixed(1)} s, ${rate} Hz, mono 16-bit)`);
} finally { rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
