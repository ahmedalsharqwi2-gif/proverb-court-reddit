// setup only (not recorded): inspect every evidence card of a campaign case through the real API, as a player would.
import { readFileSync } from 'node:fs';
const [caseId] = process.argv.slice(2);
const d = JSON.parse(readFileSync(`/downloads/proverb-court-reddit/src/server/mystery/campaign/${caseId}.json`, 'utf8'));
const call = (p, body) => fetch('http://localhost:8765' + p, { method: 'POST', headers: { 'x-dev-user': 'devplayer', 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
await fetch('http://localhost:8765/api/campaign/case/' + caseId, { headers: { 'x-dev-user': 'devplayer' } });
let n = 0; for (const e of d.evidence) { const r = await call(`/api/campaign/case/${caseId}/inspect`, { id: e.id }); n += r.status === 'ok' ? 1 : 0; }
console.log('inspected', n, 'of', d.evidence.length, 'puzzles', JSON.stringify((d.puzzles ?? []).map((p) => [p.id, p.kind, p.title])));
