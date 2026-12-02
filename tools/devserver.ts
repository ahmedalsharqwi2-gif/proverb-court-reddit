// Local dev harness (NOT shipped): serves dist/client and mounts the REAL mystery routes on an in-memory Redis fake.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { getRequestListener } from '@hono/node-server';
import { Hono } from 'hono';
import { mystery } from '../src/server/routes/mystery.ts';
import { personal } from '../src/server/routes/personal.ts';
import survival from '../src/server/routes/survival.ts';
import { duel } from '../src/server/routes/duel.ts';
import { hoot } from '../src/server/routes/hoot.ts';
import { campaign } from '../src/server/routes/campaign.ts';
import { setUser, reset, redis } from './fake-devvit.ts';
import { migrateCampaign, recordSolved, CAMPAIGN } from '../src/server/mystery/campaign.ts';
const app = new Hono(); app.route('/api/mystery', mystery); app.route('/api/personal', personal); app.route('/api/survival', survival); app.route('/api/duel', duel); app.route('/api/campaign/hoot', hoot); app.route('/api/campaign', campaign);
const handler = getRequestListener(app.fetch);
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.map': 'application/json', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const as = req.headers['x-dev-user']; if (typeof as === 'string') setUser(as); else setUser(url.searchParams.get('as') ?? 'devplayer');
  if (url.pathname === '/dev/unlock') { // DEV ONLY (trailer capture): mark the first N campaign cases solved for ?as=user. Never shipped.
    const n = Math.min(Number(url.searchParams.get('upto') ?? 0), 5); const u = url.searchParams.get('as') ?? 'devplayer';
    let p = migrateCampaign(null); for (const st of CAMPAIGN.order.slice(0, n)) p = recordSolved(p, st.caseId, true, new Date().toISOString()) ?? p;
    void redis.set(`camp:p:${u}`, JSON.stringify(p)).then(() => res.end('{"ok":true}')); return;
  }
  if (url.pathname === '/dev/reset') { reset(); res.end('{"ok":true}'); return; }
  if (url.pathname.startsWith('/api/')) { void handler(req, res); return; }
  const f = join('dist/client', url.pathname === '/' ? 'game.html' : url.pathname);
  if (existsSync(f)) { res.writeHead(200, { 'Content-Type': types[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f)); } else { res.writeHead(404); res.end('nf'); }
}).listen(8765, () => console.log('dev server on 8765'));
