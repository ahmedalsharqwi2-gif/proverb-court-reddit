// Procedural cases for PERSONAL mode only. Ranked and the daily rotation use hand-written cases.
import type { MysteryCase } from './engine.ts';
import { MYSTERIES } from './registry.ts';
import { generate, TEMPLATES } from './gen/generate.ts';
import type { Proverb } from './gen/assemble.ts';

const SKIP = new Set(['لا دخان بدون نار']);
let pool: Proverb[] | null = null;
/** Proverbs come only from the approved hand-written cases that carry cited sources. */
function proverbPool(): Proverb[] {
  if (pool) return pool;
  const seen = new Set<string>(); const out: Proverb[] = [];
  for (const m of MYSTERIES) {
    const p = m.proverb as unknown as Proverb;
    if (!p?.ar || !p.en || !p.note || !Array.isArray(p.sources) || !p.sources.length || SKIP.has(p.ar) || seen.has(p.ar)) continue;
    seen.add(p.ar); out.push({ ar: p.ar, en: p.en, note: p.note, sources: p.sources });
  }
  return (pool = out);
}
export const TEMPLATE_IDS = Object.keys(TEMPLATES);
export const PROCEDURAL_PER_TEMPLATE = 12;

function h32(s: string): string { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

/** Ids for one player: seeds are namespaced by a hash of the player so two players get different generated cases. */
export function proceduralIds(user: string): string[] {
  const k = h32(user); const ids: string[] = [];
  // Some templates reject many seeds: keep walking seeds until each template has PER_TEMPLATE cases that really generate.
  for (const t of TEMPLATE_IDS) {
    let got = 0;
    for (let i = 0; i < 400 && got < PROCEDURAL_PER_TEMPLATE; i++) { const id = `gen:${t}:${k}-${i}`; if (proceduralCase(id)) { ids.push(id); got++; } }
  }
  return ids;
}
const cache = new Map<string, MysteryCase | null>();
export function proceduralCase(id: string): MysteryCase | undefined {
  if (!id.startsWith('gen:')) return undefined;
  if (cache.has(id)) return cache.get(id) ?? undefined;
  const [, t, seed] = id.split(':');
  if (!t || !seed || !TEMPLATES[t]) return undefined;
  const r = generate(t, seed, proverbPool());
  const c = r.built ? ({ ...r.built.c, id } as unknown as MysteryCase) : null;
  if (cache.size > 200) cache.clear();
  cache.set(id, c);
  return c ?? undefined;
}
export const proverbPoolSize = () => proverbPool().length;

/** Resolve any case id (hand-written or generated). Read-only helper for other modules. */
export const caseById = (id: string): MysteryCase | undefined => MYSTERIES.find((m) => m.id === id) ?? proceduralCase(id);
