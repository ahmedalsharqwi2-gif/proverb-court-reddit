import { launch, sleep, clickNth } from './rec.mjs';
const b = await launch();
await b.nav(`http://localhost:8765/game.html?as=rec1&mock=1&mystery=1`); await sleep(1500);
for (const s of ["Enter the Old City","The Heavy Bales","Open the case file","Evidence","The stall weights","Add to notebook","The weighing at the balance"]) { await b.click(s); await sleep(800); }
await clickNth(b,'8',0); await sleep(400); await b.click('=To left pan'); await sleep(400);
await clickNth(b,'8',1); await sleep(400); await b.click('=To right pan'); await sleep(400);
await b.click('=Weigh'); await sleep(1200);
console.log((await b.text()).slice(-700)); console.log('BTN', await b.buttons());
await b.shot('/tmp/x2.png'); b.close(); process.exit(0);
