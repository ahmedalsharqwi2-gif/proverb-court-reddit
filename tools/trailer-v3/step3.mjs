import { launch, sleep, clickNth } from './rec.mjs';
const b = await launch();
await b.nav(`http://localhost:8765/game.html?as=rec1&mock=1&mystery=1`); await sleep(1500);
for (const s of ["Enter the Old City","The Heavy Bales","Open the case file","Evidence","The stall weights","Add to notebook","The weighing at the balance"]) { await b.click(s); await sleep(800); }
for (const n of ['1','2','4']) { await b.click('=Clear pans'); await sleep(300); await clickNth(b,n,0); await b.click('=To left pan'); await clickNth(b,n,1); await b.click('=To right pan'); await sleep(200); await b.click('=Weigh'); await sleep(900); console.log(n, (await b.text()).match(/Weighings.*?(?=Close|$)/)?.[0]?.slice(0,200)); }
console.log('BTN', await b.buttons()); await b.shot('/tmp/x3.png'); b.close(); process.exit(0);
