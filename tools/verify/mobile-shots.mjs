// Mobile audit: headless Chrome over CDP, 390x844 @2x. Needs the dev server running on :8765 (see docs/proofs/README.md).
// Usage: node tools/verify/mobile-shots.mjs [outDir]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';

const OUT = process.argv[2] ?? 'docs/proofs/mobile';
const WDT = Number(process.env.WIDTH ?? 390);
const BASE = 'http://localhost:8765/game.html?mock=1&mystery=1';
const PORT = 9333;
mkdirSync(OUT, { recursive: true });
const udd = `/tmp/verify-chrome-${process.pid}`;
const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${udd}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; let id = 0; const pending = new Map();
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === 'page'); if (!page) throw new Error('no page');
      ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const { res, rej } = pending.get(d.id); pending.delete(d.id); d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result); } };
      return;
    } catch { await sleep(200); }
  }
  throw new Error('could not connect to Chrome');
}
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + JSON.stringify(r.exceptionDetails.exception?.description)); return r.result.value; };

// click the first visible clickable (button / [role=button] / a) whose text matches
const click = (text, opts = {}) => ev(`(() => { const t = ${JSON.stringify(text)}.toLowerCase(); const exact = ${!!opts.exact};
  const els = [...document.querySelectorAll('button,[role=button],a,.person,.obj,.hot')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled; });
  const m = els.find((e) => { const x = (e.textContent || e.getAttribute('aria-label') || '').trim().toLowerCase(); return exact ? x === t : x.includes(t); });
  if (!m) return false; m.click(); return true; })()`);
const clickSel = async (sel, n = 0) => { const ok = await ev(`(() => { const l = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled; }); if (!l[${n}]) return false; l[${n}].click(); return true; })()`); if (!ok) throw new Error('selector not found: ' + sel); await sleep(700); };
const must = async (text, opts) => { const ok = await click(text, opts); if (!ok) throw new Error('click target not found: ' + text); await sleep(opts?.wait ?? 600); };
const buttons = () => ev(`[...document.querySelectorAll('button,[role=button],a,.person,.obj,.hot')].filter((e)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0}).map((e)=>(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,40))`);

const auditFn = (W) => { out = { overflowX: document.documentElement.scrollWidth > W || document.body.scrollWidth > W, scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), offenders: [], navOverlap: [], small: [], tiny: [] };
  const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0 && r.width > 0 && r.height > 0; };
  const desc = (e) => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ' "' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24) + '"');
  const cls = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const all = [...document.body.querySelectorAll('*')].filter(vis);
  const clipped = (e) => { for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) { if (getComputedStyle(p).overflowX !== 'visible') return true; } return false; };
  for (const e of all) { const r = e.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1) && !clipped(e) && getComputedStyle(e).position !== 'fixed') out.offenders.push(desc(e) + ` L${Math.round(r.left)} R${Math.round(r.right)}`); }
  out.wide = [...document.body.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > W + 1 && getComputedStyle(e).display !== 'none').map((e) => desc(e) + ' R' + Math.round(e.getBoundingClientRect().right) + ' pos=' + getComputedStyle(e).position + ' parentOverflowX=' + (e.parentElement ? getComputedStyle(e.parentElement).overflowX : '')).slice(0, 5);
  out.innerWidth = innerWidth; out.offenderCount = out.offenders.length; out.offenders = out.offenders.slice(0, 6);
  // fixed/sticky bars at the bottom (the bottom nav)
  const bars = all.filter((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return (s.position === 'fixed' || s.position === 'sticky') && r.bottom >= 844 - 2 && r.top > 400 && r.height < 160; });
  const barSet = new Set(bars);
  for (const b of bars) {
    const br = b.getBoundingClientRect();
    for (const e of all) {
      if (b.contains(e) || e.contains(b)) continue;
      const s = getComputedStyle(e); if (s.position === 'fixed') continue;
      if (!(e.matches('button,a,input,select,textarea,[role=button],p,h1,h2,h3,h4,strong,small,.cta,.ask,.opt') )) continue;
      const r = e.getBoundingClientRect();
      // only things the user can see at scroll position 0 (inside the viewport) and which overlap the bar area
      if (r.top < 844 && r.bottom > br.top + 1 && r.top < br.bottom && r.left < br.right && r.right > br.left) {
        const top = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), W - 1), Math.min(br.top + 4, 843));
        if (top && (b === top || b.contains(top)) && r.top < br.top + br.height / 2) out.navOverlap.push(desc(e) + ` top${Math.round(r.top)} barTop${Math.round(br.top)}`);
      }
    }
  }
  out.navOverlap = [...new Set(out.navOverlap)].slice(0, 6); out.barCount = bars.length;
  // text under 12px
  const seen = new Set();
  for (const e of all) { const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).length; if (!own) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12) { const k = cls(e); if (!seen.has(k)) { seen.add(k); out.tiny.push(k + ' ' + fs + 'px e.g. ' + JSON.stringify((e.textContent || '').trim().slice(0, 20))); } } }
  out.tiny = out.tiny.slice(0, 8); out.tinyCount = seen.size;
  // touch targets < 44px
  const tt = all.filter((e) => e.matches('button,a,[role=button],input,select,textarea,.hot,.person,.obj') && !e.closest('.hot-layer'));
  const ssee = new Set();
  for (const e of tt) { const r = e.getBoundingClientRect(); if (r.width < 44 || r.height < 44) { const k = cls(e); if (!ssee.has(k)) { ssee.add(k); out.small.push(k + ` ${Math.round(r.width)}x${Math.round(r.height)} e.g. ` + JSON.stringify((e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20))); } } }
  out.smallCount = out.small.length; out.small = out.small.slice(0, 8);
  return out; };
const AUDIT = `(${auditFn.toString()})(${WDT})`;

const results = [];
async function shot(name, note = '', settle = 500) {
  await sleep(settle);
  const top = await ev(AUDIT);
  await ev('window.scrollTo(0, 1e6)'); await sleep(300);
  const bottom = await ev(AUDIT); // scrolled to the end: can the last content be reached above the bottom bar?
  await ev('window.scrollTo(0, 0)'); await sleep(200);
  const audit = { ...top, navOverlap: bottom.navOverlap, scrollable: bottom.barCount };
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'));
  results.push({ name, audit, note });
  console.log(`captured ${name}.png  buttons: ${JSON.stringify((await buttons()).slice(0, 14))}`);
}

async function main() {
  await connect();
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: WDT, height: 844, deviceScaleFactor: WDT < 600 ? 2 : 1, mobile: WDT < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const nav = async (u) => { await send('Page.navigate', { url: u }); await sleep(2500); };
  await nav(BASE);
  await ev(`localStorage.setItem('onb-seen','1')`).catch(() => {});
  await shot('01-home-first-load', 'whatever the page shows on first load (may be onboarding)');
  await flow();
}
async function flow() {
  if (process.env.STEPS) { for (const t of JSON.parse(process.env.STEPS)) { await must(t); } await shot('explore'); return; }
  await must('Skip');
  await shot('02-home', 'courthouse home after onboarding');
  await must('Start your adventure');
  await shot('03-personal-hub', 'personal adventure hub (practice mode)');
  await must('Back', { exact: true });
  await must('Enter the case');
  await shot('04-case-intro');
  await must('Open the case file');
  await shot('05-people', 'case board, People tab');
  await clickSel('.person', 0);
  try { await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent); if (b) b.click(); return true; })()`); await sleep(900); } catch {}
  await shot('05b-people-questioned', 'after opening one person and one prompt');
  await must('Evidence', { exact: true });
  await shot('06-evidence', 'Evidence tab');
  try { await clickSel('.obj', 0); } catch { await clickSel('.ev-row', 0); } await sleep(900);
  await shot('06b-evidence-detail', 'evidence zoom overlay');
  try { await must('Add to notebook'); } catch {}
  await must('Build my verdict');
  await shot('07-verdict-1', 'verdict step 1: who did it');
  await clickSel('.opt', 0); await must('Next', { exact: true });
  await shot('07b-verdict-2', 'verdict step 2: reason');
  await clickSel('.opt', 0); await must('Next', { exact: true });
  await shot('07c-verdict-3', 'verdict step 3: cite evidence');
  await must('Deliver verdict', { wait: 1500 });
  await shot('08-result', 'result screen, after the 3s stamp animation settles', 3500);
  if (process.env.DEBUG_EXPR) console.log('DEBUG', JSON.stringify(await ev(process.env.DEBUG_EXPR)));
}
main().then(report, (e) => { console.error('SCRIPT FAILED:', e.message); report(); process.exitCode = 1; });

function report() {
  const rows = results.map((r) => { const a = r.audit; return `| ${r.name} | ${a.overflowX ? 'YES sw=' + a.scrollWidth + (a.wide?.length ? '' : ' (no element currently wider than 390; layout viewport innerWidth=' + a.innerWidth + ' stayed widened, likely by a past transient)') : 'no'} | ${a.navOverlap.length} | ${a.tinyCount} | ${a.smallCount} |`; });
  console.log('\n| screen | horizontal overflow | overlaps bottom nav | text <12px | touch targets <44px |\n|---|---|---|---|---|\n' + rows.join('\n'));
  for (const r of results) { const a = r.audit; const d = [...a.offenders.map((x) => 'overflow: ' + x), ...(a.overflowX ? (a.wide ?? []).map((x) => 'wide element: ' + x) : []), ...a.navOverlap.map((x) => 'nav-overlap: ' + x), ...a.tiny.map((x) => 'tiny: ' + x), ...a.small.map((x) => 'small: ' + x)]; if (d.length) console.log(`\n[${r.name}] details (first items)\n  ` + d.join('\n  ')); }
  writeFileSync(`${OUT}/audit.json`, JSON.stringify(results, null, 1));
  try { ws?.close(); } catch {} chrome.kill(); try { rmSync(udd, { recursive: true, force: true }); } catch {}
}
