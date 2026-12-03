// Visual regression: widths, clipping checks, key-sentence style, scenario paragraphs.
import { launch } from '/downloads/proverb-court-reddit/tools/cdp.mjs';
import { mkdirSync } from 'node:fs';

const OUT = '/downloads/readability-v2';
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:8765/game.html?mock=1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WIDTHS = [[320, 844], [360, 844], [375, 844], [390, 844], [430, 844], [768, 1024], [1280, 900]];
let failures = 0;

for (const [w, h] of WIDTHS) {
  const d = await launch({ w, h });
  await d.goto(BASE);
  await sleep(3700);
  await d.eval(`(() => { const s = document.querySelector('.opening .skip'); if (s) s.click(); return true; })()`);
  await sleep(600);
  await d.eval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /skip|got it|close/i.test(x.textContent || '')); if (b) b.click(); return true; })()`);
  await sleep(400);
  const checks = await d.eval(`(() => {
    const out = {};
    out.hscroll = document.documentElement.scrollWidth - window.innerWidth;
    out.scenParas = document.querySelectorAll('.paper .clue-p').length;
    const judge = document.querySelector('.judge-img');
    out.judgeImg = judge ? judge.src.split('/').pop() : 'MISSING';
    // overlap check: primary buttons vs scenario card
    const rects = [...document.querySelectorAll('.paper, .cta')].map((e) => e.getBoundingClientRect());
    out.overlaps = 0;
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.overlaps++;
    }
    return out;
  })()`);
  await d.shot(`${OUT}/case-${w}.png`);
  await d.eval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').includes('Look at the evidence')); if (b) b.click(); return true; })()`);
  await sleep(700);
  await d.eval(`(() => { document.querySelectorAll('.flip').forEach((c) => { if (!c.classList.contains('flipped')) c.click(); }); return true; })()`);
  await sleep(1200); // flip animation + height transition
  const ev = await d.eval(`(() => {
    const out = { clipped: [], keyRatio: [], hscroll: document.documentElement.scrollWidth - window.innerWidth };
    document.querySelectorAll('.flip.flipped').forEach((c) => {
      const back = c.querySelector('.back');
      if (back.scrollHeight > c.clientHeight + 2) out.clipped.push(back.scrollHeight - c.clientHeight);
      const txt = back.textContent || '';
      const key = back.querySelector('.key-s');
      out.keyRatio.push(key ? Math.round(100 * (key.textContent || '').length / Math.max(1, txt.length)) : -1);
    });
    return out;
  })()`);
  await d.shot(`${OUT}/evidence-${w}.png`);
  const bad = [];
  if (checks.hscroll > 0 || ev.hscroll > 0) bad.push('HSCROLL');
  if (checks.overlaps > 0) bad.push('OVERLAP:' + checks.overlaps);
  if (ev.clipped.length) bad.push('CLIPPED:' + ev.clipped.join(','));
  if (checks.judgeImg === 'MISSING') bad.push('NO-JUDGE-IMG');
  if (bad.length) failures++;
  console.log(`W${w}: hscroll=${checks.hscroll}/${ev.hscroll} scenParas=${checks.scenParas} judge=${checks.judgeImg} overlaps=${checks.overlaps} clipped=[${ev.clipped}] keyPct=[${ev.keyRatio}] ${bad.length ? 'FAIL ' + bad.join(' ') : 'OK'}`);
  await d.close();
}
console.log(failures ? `FAILURES: ${failures}` : 'ALL CLEAN');
