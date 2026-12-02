// Dev harness (not shipped): builds tools/hoot-ui-entry.ts with the esbuild that ships with the Devvit toolchain,
// writes a static page to /tmp/hh, and takes 390x844 screenshots with headless Chrome.
// Usage: node tools/hoot-ui-shots.mjs [view]  -> /tmp/shots/*.png and a DOM report per view
import { writeFileSync, symlinkSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { buildSync } = createRequire(import.meta.url)(process.cwd() + '/node_modules/@devvit/build-pack/node_modules/esbuild/lib/main.js');
const r = buildSync({ entryPoints: ['tools/hoot-ui-entry.ts'], bundle: true, format: 'iife', write: false, outdir: 'x', logLevel: 'error', external: ['art/*'] });
const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text; const css = r.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
const page = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>${css}</style><body style="margin:0"><div id=r style="padding:8px"></div><script>${js}</script>`;
const dir = '/tmp/hh'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
writeFileSync(dir + '/index.html', page);
symlinkSync(process.cwd() + '/src/client/public/art', dir + '/art');
mkdirSync('/tmp/shots', { recursive: true });
const shots = process.argv[2] ? [process.argv[2]] : ['ach', 'ach&unlock=1', 'profile', 'book', 'book&celebrate=1', 'lens', 'lens&stage=1', 'lens&click=1', 'hoot'];
for (const s of shots) {
  const name = s.replace(/[&=]/g, '_');
  const args = ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--window-size=390,844', '--virtual-time-budget=4000', ...(s.includes('unlock') ? ['--force-prefers-reduced-motion'] : []), `file:///tmp/hh/index.html?v=${s}`];
  execFileSync('google-chrome', [...args.slice(0, -1), `--screenshot=/tmp/shots/${name}.png`, args.at(-1)], { stdio: 'ignore', timeout: 30000 });
  const dom = execFileSync('google-chrome', [...args.slice(0, -1), '--dump-dom', args.at(-1)], { encoding: 'utf8', timeout: 30000 });
  console.log(name, (dom.match(/<pre id="report"[^>]*>([\s\S]*?)<\/pre>/) ?? [])[1]?.slice(0, 900));
}
