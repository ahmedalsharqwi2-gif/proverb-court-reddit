import { launch, sleep, clickNth } from './rec.mjs';
const b = await launch();
await b.nav(`http://localhost:8765/game.html?as=recA&mock=1&mystery=1`); await sleep(1500);
for (const s of ["Enter the Old City","The Heavy Bales","Open the case file","Evidence","The stall weights","Add to notebook","The weighing at the balance"]) { await b.click(s); await sleep(700); }
await b.start('/downloads/trailer-v3/rec/balance'); await sleep(700);
for (const n of ['1','4']) { await clickNth(b,n,0); await sleep(500); await b.click('=To left pan'); await sleep(500); await clickNth(b,n,1); await sleep(500); await b.click('=To right pan'); await sleep(700); await b.click('=Weigh'); await sleep(1800); await b.click('=Clear pans'); await sleep(300); }
await sleep(500); const n = await b.stop(); console.log('frames', n); b.close(); process.exit(0);
