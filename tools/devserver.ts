// Local dev harness (NOT shipped): serves dist/client and runs the real mystery engine with in-memory storage.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { ask, deliver, inspect, newSession, toPublic } from '../src/server/mystery/engine.ts';
import { MERCHANT_CHEST as C } from '../src/server/mystery/merchant-chest.ts';
const sessions = new Map<string, any>(); const results = new Map<string, any>(); const dist: Record<string, number> = {};
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.map': 'application/json' };
const json = (res: any, code: number, o: unknown) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x'); const user = 'devplayer';
  if (url.pathname.startsWith('/api/mystery/')) {
    const parts = url.pathname.split('/'); const act = parts[4];
    const s = sessions.get(user) ?? newSession(C);
    if (req.method === 'GET') return json(res, 200, { status: 'ok', mystery: toPublic(C), session: s, ...(results.get(user) ? { reveal: results.get(user) } : {}) });
    let body = ''; for await (const ch of req) body += ch; const b = JSON.parse(body || '{}');
    if (act === 'ask' || act === 'inspect') { const r = act === 'ask' ? ask(C, s, b.id) : inspect(C, s, b.id); if (!r.ok) return json(res, 400, { status: 'error', message: r.message }); sessions.set(user, r.session); return json(res, 200, { status: 'ok', session: r.session, entry: r.entry }); }
    if (act === 'verdict') { const r = deliver(C, s, b); if (!r.ok) return json(res, 400, { status: 'error', message: r.message }); dist[b.verdictId] = (dist[b.verdictId] ?? 0) + 1; r.reveal.community = { total: 1, distribution: dist, top: [{ user, score: r.reveal.breakdown.total }] }; sessions.set(user, r.session); results.set(user, r.reveal); return json(res, 200, { status: 'ok', session: r.session, reveal: r.reveal }); }
    return json(res, 404, { status: 'error', message: 'nope' });
  }
  if (url.pathname === '/dev/reset') { sessions.clear(); results.clear(); for (const k in dist) delete dist[k]; return json(res, 200, { ok: true }); }
  const f = join('dist/client', url.pathname === '/' ? 'game.html' : url.pathname);
  if (existsSync(f)) { res.writeHead(200, { 'Content-Type': types[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f)); } else { res.writeHead(404); res.end('nf'); }
}).listen(8765, () => console.log('dev server on 8765'));
