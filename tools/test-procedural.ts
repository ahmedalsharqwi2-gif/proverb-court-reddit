// Real checks on the procedural generator through the REAL engine (no Reddit, no Redis).
import { proceduralCase, proceduralIds, proverbPoolSize } from '../src/server/mystery/procedural.ts';
import { validateCase, newSession, ask, inspect, toPublic } from '../src/server/mystery/engine.ts';
let bad = 0; const users = ['alice', 'bob', 'carol'];
console.log('proverb pool', proverbPoolSize());
const titles = new Set<string>(); let n = 0;
for (const u of users) for (const id of proceduralIds(u)) {
  const c = proceduralCase(id); n++;
  if (!c) { console.log('FAIL generate', id); bad++; continue; }
  const probs = validateCase(c); if (probs.length) { console.log('FAIL validate', id, probs[0]); bad++; }
  const again = proceduralCase(id); if (JSON.stringify(again) !== JSON.stringify(c)) { console.log('FAIL determinism', id); bad++; }
  const pub = JSON.stringify(toPublic(c)); if (pub.includes(c.solution.verdictId + '"') && /solution|decisive/.test(pub)) { console.log('FAIL leak', id); bad++; }
  titles.add(c.title);
}
const a = new Set(proceduralIds('alice').map((i) => JSON.stringify(proceduralCase(i)?.intro)));
const b = new Set(proceduralIds('bob').map((i) => JSON.stringify(proceduralCase(i)?.intro)));
console.log('cases', n, 'distinct titles', titles.size, 'alice/bob shared intros', [...a].filter((x) => b.has(x)).length, bad ? 'FAIL' : 'PASS');
process.exit(bad ? 1 : 0);
