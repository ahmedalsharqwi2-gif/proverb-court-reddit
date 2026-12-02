// Dev harness: node tools/finale-shots.mjs  -> /tmp/shots/finale-<n>.png at 390x844
import { writeFileSync, symlinkSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { buildSync } = createRequire(import.meta.url)(process.cwd() + '/node_modules/@devvit/build-pack/node_modules/esbuild/lib/main.js');
const r = buildSync({ entryPoints: ['tools/finale-entry.ts'], bundle: true, format: 'iife', write: false, outdir: 'x', logLevel: 'error', loader: { '.json': 'json' } });
const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text; const css = r.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
const dir = '/tmp/fh'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
writeFileSync(dir + '/index.html', `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>${css}</style><body style="margin:0;background:#1d0a14"><div id=r></div><script>${js}</script>`);
symlinkSync(process.cwd() + '/src/client/public/art', dir + '/art');
mkdirSync('/tmp/shots', { recursive: true });
for (const n of (process.argv[2] ?? '0,3,4,5,8,9,10,11').split(',')) {
  execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=390,844', '--virtual-time-budget=3000', `--screenshot=/tmp/shots/finale-${n}.png`, `file://${dir}/index.html?beat=${n}`], { stdio: 'ignore', timeout: 30000 });
}
