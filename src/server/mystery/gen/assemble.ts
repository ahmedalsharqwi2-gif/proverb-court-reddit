// @ts-nocheck: vendored generator, strictness checked by tools/test-procedural.ts instead
import { analyze, contentProblems, contradicts, validateCase, Rng } from './core.ts';
import type { Model, MysteryCase, Ref, Src, Analysis } from './core.ts';

export type Item = { id: string; kind: 'e' | 'q'; src: Src; ev?: { title: string; kind: string; glance: string; detail: string }; q?: { characterId: string; text: string; answer: string } };
export type Proverb = { ar: string; en: string; note: string; sources: string[]; tags?: string[] };
export type Spec = {
  template: string; theme: string; title: string; setting: string; intro: string; fictionExtra?: string;
  characters: Array<{ id: string; name: string; role: string; blurb: string }>;
  verdicts: Array<{ id: string; text: string }>; // ids = suspect ids
  reasons: { correct: string; wrong: string[] };
  items: Item[]; fillers: Item[]; model: Model;
  claimSummaries: Record<Ref, string>; // keyed by culprit claim ref
  truth: string; explanation: string; secrets: string[]; culpritName: string;
};
export type Built = { c: MysteryCase; stats: Analysis & { budget: number; pool: number; distinctPaths: number }; model: Model; spec: Spec };

export function assemble(spec: Spec, rng: Rng, id: string, proverbs: Proverb[]): { built?: Built; reject?: string } {
  if (spec.items.filter((i) => i.kind === 'e').length > 6) return { reject: 'too many evidence items' };
  const fillers = rng.shuffle(spec.fillers.filter((i) => i.kind === 'e'));
  const ev = [...spec.items.filter((i) => i.kind === 'e')];
  for (const f of fillers) { if (ev.length >= 6) break; ev.push(f); }
  if (ev.length !== 6) return { reject: 'not enough evidence' };
  const qs = [...spec.items.filter((i) => i.kind === 'q'), ...spec.fillers.filter((i) => i.kind === 'q')];
  const m = spec.model;
  m.srcs = [...spec.items, ...spec.fillers.filter((f) => ev.includes(f) || f.kind === 'q')].map((i) => i.src);
  const qRefs = qs.map((q) => `q:${q.id}`), eRefs = ev.map((e) => `e:${e.id}`);
  const probe = analyze(m, qRefs, eRefs, 6);
  if (!probe.ok) return { reject: probe.problems.join(';') };
  if (probe.minQ < 2) return { reject: 'needs fewer than 2 questions' };
  if (probe.decisive.length < 2 || probe.decisive.length > 4) return { reject: `decisive size ${probe.decisive.length}` };
  // contradictions: culprit claims against reliable facts
  const claimSrcs = m.srcs.filter((s) => !s.reliable && s.claims.some((c) => c.s === m.culprit));
  const contras: MysteryCase['solution']['contradictions'] = [];
  for (const cs of claimSrcs) {
    const pairs: Array<[Ref, Ref]> = [];
    for (const r of m.srcs.filter((x) => x.reliable)) if (cs.claims.some((cl) => r.facts.some((f) => contradicts(m, cl, f)))) pairs.push([cs.ref, r.ref]);
    if (pairs.length) contras.push({ id: `c-${contras.length + 1}`, summary: spec.claimSummaries[cs.ref] ?? cs.note, pairs });
  }
  if (contras.length < 2) return { reject: 'fewer than 2 genuine contradictions' };
  contras.length = 2;
  // budget from the engine's own reachability formula
  const need = new Set<string>(probe.decisive.filter((r) => r.startsWith('q:')));
  for (const k of contras) { const cheapest = [...k.pairs].sort((a, b) => a.filter((r) => r.startsWith('q:') && !need.has(r)).length - b.filter((r) => r.startsWith('q:') && !need.has(r)).length)[0]; for (const r of cheapest) if (r.startsWith('q:')) need.add(r); }
  const budget = Math.max(5, Math.min(8, need.size + 1));
  if (qRefs.length < budget + 4) return { reject: 'pool too small' };
  const stats = analyze(m, qRefs, eRefs, budget);
  if (!stats.ok) return { reject: 'budget analysis failed' };
  // distinct decisive paths = distinct minimal solving sets
  const prov = rng.pick(proverbs);
  const missed: Record<string, string> = {};
  for (const r of [...probe.decisive, ...contras.flatMap((k) => k.pairs.flat())]) { const s = m.srcs.find((x) => x.ref === r); if (s) missed[r] = s.note; }
  const reasonList = rng.shuffle([{ id: 'r-evidence', text: spec.reasons.correct }, ...spec.reasons.wrong.map((t, i) => ({ id: `r-alt${i + 1}`, text: t }))]);
  const c: MysteryCase = {
    id, title: spec.title, subtitle: 'The Court of Mysteries',
    fiction: `A fictional case generated for this game. The people, the places and the events are invented.${spec.fictionExtra ? ' ' + spec.fictionExtra : ''} Only the proverb is real folklore.`,
    setting: spec.setting, intro: spec.intro.replace('{budget}', String(budget)),
    questionBudget: budget, maxSupport: Math.max(3, probe.decisive.length), maxContradictions: 2,
    characters: spec.characters,
    evidence: rng.shuffle(ev).map((e) => ({ id: e.id, ...e.ev! })),
    questions: rng.shuffle(qs).map((q) => ({ id: q.id, ...q.q! })),
    verdicts: spec.verdicts, reasons: reasonList,
    solution: { verdictId: m.culprit, reasonId: 'r-evidence', decisive: probe.decisive, contradictions: contras, truth: spec.truth, missed },
    proverb: { ar: prov.ar, en: prov.en, note: prov.note, sources: prov.sources },
    explanation: spec.explanation,
  };
  const probs = [...validateCase(c), ...contentProblems(c, spec.culpritName, spec.secrets)];
  if (probs.length) return { reject: probs[0] };
  return { built: { c, stats: { ...stats, budget, pool: qs.length, distinctPaths: stats.minSolutions }, model: m, spec } };
}
