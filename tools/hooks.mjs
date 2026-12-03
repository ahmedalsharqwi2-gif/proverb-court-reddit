import { pathToFileURL } from 'node:url';
export async function resolve(spec, ctx, next) {
  if (spec.endsWith('.json') && spec.startsWith('.')) { const r = await next(spec, ctx); return { ...r, importAttributes: { type: 'json' } }; }
  if (spec === '@devvit/web/server') return { url: pathToFileURL(process.cwd() + '/tools/fake-devvit.ts').href, shortCircuit: true };
  if (!spec.startsWith('.') && !spec.startsWith('/') && !spec.startsWith('node:') && !spec.startsWith('file:')) return next(spec, ctx);
  try { return await next(spec, ctx); } catch (e) {
    for (const ext of ['.ts']) { try { return await next(spec + ext, ctx); } catch { /* try next */ } }
    throw e;
  }
}
