/** The proverb pool for generated cases: only from approved hand-written cases that carry cited sources. */
import { MYSTERIES } from '../registry.ts';
import type { Proverb } from './assemble.ts';

const SKIP = new Set(['لا دخان بدون نار']);
let pool: Proverb[] | null = null;
export function proverbPool(): Proverb[] {
  if (pool) return pool;
  const seen = new Set<string>(); const out: Proverb[] = [];
  for (const m of MYSTERIES) {
    const p = m.proverb as unknown as Proverb;
    if (!p?.ar || !p.en || !p.note || !Array.isArray(p.sources) || !p.sources.length || SKIP.has(p.ar) || seen.has(p.ar)) continue;
    seen.add(p.ar); out.push({ ar: p.ar, en: p.en, note: p.note, sources: p.sources });
  }
  return (pool = out);
}
/** Default pool for offline generation and tests. */
export const PROVERBS: Proverb[] = proverbPool();
