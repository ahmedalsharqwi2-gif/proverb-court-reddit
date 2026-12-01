/** Deterministic investigation engine: validation, session rules, scoring. No randomness, no LLM. */
import type {
  MysteryReveal, MysterySession, NotebookEntry, PublicMystery, Ref, ScoreBreakdown, VerdictRequest,
} from '../../shared/mystery-types';

export type MysteryCase = {
  id: string; title: string; subtitle: string; fiction: string; setting: string; intro: string;
  questionBudget: number; maxSupport: number; maxContradictions: number;
  characters: Array<{ id: string; name: string; role: string; blurb: string }>;
  evidence: Array<{ id: string; title: string; kind: string; glance: string; detail: string }>;
  questions: Array<{ id: string; characterId: string; text: string; answer: string }>;
  verdicts: Array<{ id: string; text: string }>;
  reasons: Array<{ id: string; text: string }>;
  solution: {
    verdictId: string; reasonId: string; decisive: Ref[];
    contradictions: Array<{ id: string; summary: string; pairs: Array<[Ref, Ref]> }>;
    truth: string; missed: Record<string, string>;
  };
  proverb: { ar: string; en: string; note: string; sources: string[] };
  explanation: string;
  /** Passport stamp earned by a correct verdict. Defaults to the case id and title. */
  stamp?: { id: string; name: string };
};

export const SCORING = { verdict: 50, unsupportedVerdict: 25, reason: 15, contradictions: 15, evidence: 20, minDecisiveForVerdict: 2 } as const;

/** Schema + solvability validation. Returns a list of problems (empty = valid). */
export function validateCase(c: MysteryCase): string[] {
  const p: string[] = [];
  const evIds = new Set(c.evidence.map((e) => e.id));
  const qIds = new Set(c.questions.map((q) => q.id));
  const refOk = (r: string) => (r.startsWith('e:') ? evIds.has(r.slice(2)) : r.startsWith('q:') ? qIds.has(r.slice(2)) : false);
  if (evIds.size !== c.evidence.length) p.push('duplicate evidence id');
  if (qIds.size !== c.questions.length) p.push('duplicate question id');
  if (!c.verdicts.some((v) => v.id === c.solution.verdictId)) p.push('solution verdict missing');
  if (!c.reasons.some((r) => r.id === c.solution.reasonId)) p.push('solution reason missing');
  for (const q of c.questions) if (!c.characters.some((x) => x.id === q.characterId)) p.push(`question ${q.id} unknown character`);
  for (const r of c.solution.decisive) if (!refOk(r)) p.push(`bad decisive ref ${r}`);
  for (const k of c.solution.contradictions) for (const [a, b] of k.pairs) { if (!refOk(a) || !refOk(b)) p.push(`bad pair ${k.id}`); }
  // Solvability: a path exists that discovers every decisive ref and one pair per contradiction within the budget.
  const need = new Set<string>();
  for (const r of c.solution.decisive) if (r.startsWith('q:')) need.add(r);
  for (const k of c.solution.contradictions) {
    const best = k.pairs.map((pr) => pr.filter((r) => r.startsWith('q:')).length).sort((a, b) => a - b)[0] ?? 0;
    // cheapest pair: add its question refs (evidence is free)
    const cheapest = [...k.pairs].sort((a, b) => a.filter((r) => r.startsWith('q:') && !need.has(r)).length - b.filter((r) => r.startsWith('q:') && !need.has(r)).length)[0];
    if (cheapest && best >= 0) for (const r of cheapest) if (r.startsWith('q:')) need.add(r);
  }
  if (need.size > c.questionBudget) p.push(`needs ${need.size} questions but budget is ${c.questionBudget}`);
  if (c.questions.length <= c.questionBudget) p.push('budget must be smaller than the question pool (meaningful choices)');
  if (c.solution.decisive.length < SCORING.minDecisiveForVerdict) p.push('too few decisive refs');
  if (c.solution.decisive.length > c.maxSupport) p.push('maxSupport smaller than decisive refs');
  return p;
}

export function toPublic(c: MysteryCase): PublicMystery {
  return {
    id: c.id, title: c.title, subtitle: c.subtitle, fiction: c.fiction, setting: c.setting, intro: c.intro,
    questionBudget: c.questionBudget, maxSupport: c.maxSupport, maxContradictions: c.maxContradictions,
    characters: c.characters,
    evidence: c.evidence.map(({ id, title, kind, glance }) => ({ id, title, kind, glance })),
    questions: c.questions.map(({ id, characterId, text }) => ({ id, characterId, text })),
    verdicts: c.verdicts, reasons: c.reasons,
  };
}

export function newSession(c: MysteryCase): MysterySession {
  return { caseId: c.id, asked: [], inspected: [], done: false, questionsLeft: c.questionBudget, notebook: [] };
}

function entryFor(c: MysteryCase, ref: Ref): NotebookEntry | null {
  if (ref.startsWith('q:')) {
    const q = c.questions.find((x) => x.id === ref.slice(2));
    const who = q && c.characters.find((x) => x.id === q.characterId);
    return q && who ? { ref, label: q.text, text: q.answer, who: who.name } : null;
  }
  const e = c.evidence.find((x) => x.id === ref.slice(2));
  return e ? { ref, label: e.title, text: e.detail, who: 'Evidence' } : null;
}

export type Step = { ok: true; session: MysterySession; entry: NotebookEntry } | { ok: false; message: string };

export function ask(c: MysteryCase, s: MysterySession, questionId: string): Step {
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  const ref = `q:${questionId}`;
  const entry = entryFor(c, ref);
  if (!entry) return { ok: false, message: 'unknown question' };
  const existing = s.notebook.find((n) => n.ref === ref);
  if (existing) return { ok: true, session: s, entry: existing }; // repeat asks are free, never double-charged
  if (s.questionsLeft <= 0) return { ok: false, message: 'no questions left' };
  const next = { ...s, asked: [...s.asked, questionId], questionsLeft: s.questionsLeft - 1, notebook: [...s.notebook, entry] };
  return { ok: true, session: next, entry };
}

export function inspect(c: MysteryCase, s: MysterySession, evidenceId: string): Step {
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  const ref = `e:${evidenceId}`;
  const entry = entryFor(c, ref);
  if (!entry) return { ok: false, message: 'unknown evidence' };
  const existing = s.notebook.find((n) => n.ref === ref);
  if (existing) return { ok: true, session: s, entry: existing };
  return { ok: true, session: { ...s, inspected: [...s.inspected, evidenceId], notebook: [...s.notebook, entry] }, entry };
}

const sameSet = (a: [Ref, Ref], b: [Ref, Ref]) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

export type Verdict = { ok: true; session: MysterySession; reveal: MysteryReveal } | { ok: false; message: string };

export function deliver(c: MysteryCase, s: MysterySession, req: VerdictRequest): Verdict {
  if (s.done) return { ok: false, message: 'a verdict was already delivered for this case' };
  if (!c.verdicts.some((v) => v.id === req.verdictId)) return { ok: false, message: 'unknown verdict' };
  if (!c.reasons.some((r) => r.id === req.reasonId)) return { ok: false, message: 'unknown reason' };
  const known = new Set(s.notebook.map((n) => n.ref));
  const support = [...new Set(req.support)];
  if (support.length !== req.support.length || support.length > c.maxSupport) return { ok: false, message: 'invalid supporting evidence' };
  if (support.some((r) => !known.has(r))) return { ok: false, message: 'you can only cite what you have discovered' };
  if (req.contradictions.length > c.maxContradictions) return { ok: false, message: 'too many contradictions' };
  for (const [a, b] of req.contradictions) if (a === b || !known.has(a) || !known.has(b)) return { ok: false, message: 'invalid contradiction' };

  const sol = c.solution;
  const decisiveFound = sol.decisive.filter((r) => known.has(r)).length;
  const verdictCorrect = req.verdictId === sol.verdictId;
  const supported = decisiveFound >= SCORING.minDecisiveForVerdict;
  const verdict = verdictCorrect ? (supported ? SCORING.verdict : SCORING.unsupportedVerdict) : 0;
  const verdictNote = !verdictCorrect ? 'Not the right verdict.'
    : supported ? 'Right verdict, backed by what you discovered.'
    : 'Right verdict, but you found too little of the decisive evidence to support it. Half marks.';

  const reasonPoints = req.reasonId === sol.reasonId ? SCORING.reason : 0;
  const foundGroups = new Set<string>();
  let wrong = 0;
  for (const pair of req.contradictions) {
    const g = sol.contradictions.find((k) => k.pairs.some((pp) => sameSet(pp, pair)));
    if (g && !foundGroups.has(g.id)) foundGroups.add(g.id);
    else wrong += 1;
  }
  const perGroup = SCORING.contradictions / sol.contradictions.length;
  const contradictionPoints = Math.max(0, Math.round(perGroup * foundGroups.size - 4 * wrong));

  const correctSupport = support.filter((r) => sol.decisive.includes(r)).length;
  const wrongSupport = support.length - correctSupport;
  const evidence = Math.max(0, Math.round((SCORING.evidence * (correctSupport - 0.5 * wrongSupport)) / sol.decisive.length));

  const reasoning = reasonPoints + contradictionPoints;
  const total = verdict + reasoning + evidence;
  const breakdown: ScoreBreakdown = {
    verdict, verdictMax: SCORING.verdict, verdictNote,
    reasoning, reasoningMax: SCORING.reason + SCORING.contradictions, reasonPoints, contradictionPoints,
    evidence, evidenceMax: SCORING.evidence, total,
    contradictionsFound: foundGroups.size, contradictionsTotal: sol.contradictions.length,
    decisiveFound, decisiveTotal: sol.decisive.length, xp: total,
  };
  // Missed leads, derived from structure: decisive refs never discovered, plus for each contradiction the player
  // could not complete, the refs of the cheapest pair they still lacked. A completed pair of any alternative counts as found.
  const missedRefs: string[] = sol.decisive.filter((r) => !known.has(r));
  for (const k of sol.contradictions) {
    if (k.pairs.some((pr) => pr.every((r) => known.has(r)))) continue;
    const cheapest = [...k.pairs].sort((x, y) => x.filter((r) => !known.has(r)).length - y.filter((r) => !known.has(r)).length)[0];
    for (const r of cheapest ?? []) if (!known.has(r)) missedRefs.push(r);
  }
  const missedLeads = missedRefs.filter((r, i, a) => a.indexOf(r) === i).map((r) => sol.missed[r] ?? '').filter(Boolean);
  const reveal: MysteryReveal = {
    breakdown, verdictCorrect,
    correctVerdict: c.verdicts.find((v) => v.id === sol.verdictId)!,
    correctReason: c.reasons.find((r) => r.id === sol.reasonId)!,
    truth: sol.truth, proverb: c.proverb, explanation: c.explanation, missedLeads,
    genuineContradictions: sol.contradictions.map((k) => k.summary),
  };
  return { ok: true, session: { ...s, done: true }, reveal };
}
