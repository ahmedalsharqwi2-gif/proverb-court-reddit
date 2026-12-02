// usage: node flow.mjs user "step" ...   step forms: text | =exact | #n:text (nth exact) | @ms (sleep) | ?(print)
import { launch, sleep, clickNth } from './rec.mjs';
const [user, ...steps] = process.argv.slice(2);
import { writeFileSync } from 'node:fs';
let recName = ''; const b = await launch();
await b.nav(`http://localhost:8765/game.html?as=${user}&mock=1&mystery=1`); await sleep(1500);
for (const s of steps) {
  if (s.startsWith('REC:')) { await b.start('/downloads/trailer-v3/rec/' + s.slice(4)); recName = s.slice(4); continue; }
  if (s === 'STOP') { console.log('frames', await b.stop()); continue; }
  if (s.startsWith('S:')) { const px = +s.slice(2); for (let i = 0; i < 12; i++) { await b.ev(`(()=>{const d=${px}/12;window.scrollBy(0,d);for(const e of document.querySelectorAll('*')){const c=getComputedStyle(e).overflowY;if((c==='auto'||c==='scroll')&&e.scrollHeight>e.clientHeight+5)e.scrollBy(0,d)}})()`); await sleep(60); } continue; }
  if (s[0] === '@') { await sleep(+s.slice(1)); continue; }
  if (s === '??') { console.log('TAIL', (await b.ev('document.body.innerText.replace(/\\s+/g," ")')).slice(-900)); continue; }
  if (s === '?') { console.log('TEXT', (await b.text()).slice(0, 600)); console.log('BTN', await b.buttons()); continue; }
  if (s.startsWith('L:')) { const t = s.slice(2); const ok = await b.ev(`(()=>{const es=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&(x.textContent||'').trim()===${JSON.stringify(t)});const e=es[es.length-1];if(!e)return false;e.click();return true})()`); console.log('LAST', t, ok); await sleep(700); continue; }
  const sm = s.match(/^\$(\d+):(.*)$/); if (sm) { const r = await b.ev(`(()=>{const ss=[...document.querySelectorAll('select')].filter(x=>x.offsetParent);const e=ss[${sm[1]}];if(!e)return 'noselect';const o=[...e.options].find(o=>o.textContent.includes(${JSON.stringify(sm[2])}));if(!o)return 'noopt';e.value=o.value;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 'ok'})()`); console.log('SEL', s, r); await sleep(400); continue; }
  const m = s.match(/^#(\d+):(.*)$/); const ok = m ? await clickNth(b, m[2], +m[1]) : await b.click(s); console.log('CLICK', s, ok); await sleep(700);
}
await b.shot('/tmp/xf.png'); b.close(); process.exit(0);
