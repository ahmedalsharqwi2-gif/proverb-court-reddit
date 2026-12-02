import { launch, sleep } from './rec.mjs';
const [user, ...steps] = process.argv.slice(2);
const b = await launch();
await b.nav(`http://localhost:8765/game.html?as=${user}&mock=1&mystery=1`); await sleep(1500);
for (const s of steps) { const ok = await b.click(s); console.log('CLICK', s, ok); await sleep(900); }
console.log((await b.text()).slice(0, 500)); console.log('BTN', await b.buttons());
await b.shot('/tmp/x1.png'); b.close(); process.exit(0);
