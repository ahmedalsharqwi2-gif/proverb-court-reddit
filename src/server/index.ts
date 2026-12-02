import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { api } from './routes/api';
import { mystery } from './routes/mystery';
import { personal } from './routes/personal';
import survival from './routes/survival';
import { hoot } from './routes/hoot';
import { campaign } from './routes/campaign';
import { duel } from './routes/duel';
import { forms } from './routes/forms';
import { menu } from './routes/menu';
import { triggers } from './routes/triggers';
import { scheduler } from './routes/scheduler';
import { rateLimit } from './core/ratelimit';

const app = new Hono();
const internal = new Hono();

app.use('/api/*', rateLimit);

internal.route('/menu', menu);
internal.route('/form', forms);
internal.route('/triggers', triggers);
internal.route('/scheduler', scheduler);

app.route('/api/mystery', mystery);
app.route('/api/personal', personal);
app.route('/api/survival', survival);
app.route('/api/duel', duel);
app.route('/api/campaign/hoot', hoot);
app.route('/api/campaign', campaign);
app.route('/api', api);
app.route('/internal', internal);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
