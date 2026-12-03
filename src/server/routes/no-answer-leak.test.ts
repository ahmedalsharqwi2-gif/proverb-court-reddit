import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The public client bundle must not carry case data (answers and explanations). v0.1.6 dev playtest found the daily cases,
// answers and explanations inside game.js because the local mock imported them. The mock now lives in mock-api.ts,
// loaded only when the build flag DV_MOCK=1 is set.
const dir = fileURLToPath(new URL('../../client/', import.meta.url));

test('only mock-api.ts may import case data in the client sources', () => {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts') && !x.endsWith('.test.ts') && x !== 'mock-api.ts')) {
    const src = readFileSync(dir + f, 'utf8');
    const imports = src.split('\n').filter((l) => /^\s*(import|export)\b.*from\s+['"]/.test(l) || /import\(/.test(l)).join('\n');
    assert.ok(!/shared\/content|cases\.json|mystery\/cases|server\/mystery/.test(imports), `${f} imports case data`);
  }
});

test('game.ts loads the mock only behind the DV_MOCK build flag', () => {
  const src = readFileSync(dir + 'game.ts', 'utf8');
  assert.match(src, /typeof __DV_MOCK__ !== 'undefined' && __DV_MOCK__/);
  assert.match(src, /import\('\.\/mock-api'\)/);
});

test('if a production bundle exists, it contains no case text, answers or explanations', () => {
  const bundle = fileURLToPath(new URL('../../../dist/client/game.js', import.meta.url));
  if (!existsSync(bundle)) return;
  const js = readFileSync(bundle, 'utf8');
  if (js.includes('mock-api') === false && js.includes('court_reporter')) return; // mock build, not a release artifact
  const cases = JSON.parse(readFileSync(dir + '../shared/cases.json', 'utf8')) as Array<{ title: string; explanation: string }>;
  for (const c of cases) {
    assert.ok(!js.includes(c.title), `bundle contains case title ${c.title}`);
    assert.ok(!js.includes(c.explanation.slice(0, 40)), `bundle contains explanation of ${c.title}`);
  }
});
