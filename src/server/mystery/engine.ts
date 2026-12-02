/** Deterministic investigation engine: validation, session rules, scoring. No randomness, no LLM. */
import { timelineCheck, timelinePublic } from '../../shared/puzzles.ts';
import { scoreDeduction } from '../../shared/deduction-scoring.ts';
import { publicSpec as v3Public, check as v3Check, recordEvidence } from './puzzles-v3/index.ts';

/** Public puzzle spec for one session: the confrontation only offers evidence the player has already inspected. */
function specFor(kind: string, session?: MysterySession): unknown {
  const sp = v3Public(kind) as Record<string, unknown> | null;
  if (sp && kind === 'inn' && Array.isArray(sp.records)) { const gate = recordEvidence('inn'); return { ...sp, records: (sp.records as Array<{ id: string }>).filter((r) => !gate[r.id] || session?.inspected.includes(gate[r.id]!)) }; }
  if (sp && kind === 'confront' && Array.isArray(sp.evidence) && Array.isArray(sp.statements)) {
    return {
      ...sp,
      evidence: (sp.evidence as Array<{ id: string }>).filter((e) => session?.inspected.includes(e.id)),
      statements: (sp.statements as Array<{ id: string }>).filter((x) => session?.notebook.some((n) => n.ref === `q:${x.id}`)),
    };
  }
  if (sp && kind === 'board' && Array.isArray(sp.cards)) return { ...sp, cards: (sp.cards as Array<{ id: string; caseId: string }>).filter((c) => boardSeen(c, session)) };
  return sp;
}
/** A finale board record is shown only once the player has inspected the evidence it comes from. */
const boardSeen = (c: { id: string; caseId: string }, s?: MysterySession): boolean => !!s && (s.seen?.includes(`${c.caseId}:${c.id}`) === true || s.inspected.includes(c.id));
import type {
  MysteryReveal, MysterySession, NotebookEntry, PublicMystery, Ref, VerdictRequest,
} from '../../shared/mystery-types';

/** Campaign fields on a case item. `when`: the item exists only while every listed flag is set on the
 *  player's campaign progress. `optional` + `setsFlag`: a Seal Mark card; it is never part of the
 *  solution, never decisive, never in a contradiction pair, and sets its flag when inspected. */
export type CaseEvidence = { id: string; title: string; kind: string; glance: string; detail: string; hotspot?: string; optional?: boolean; setsFlag?: string; when?: string[]; unlockedBy?: string };
export type CaseQuestion = { id: string; characterId: string; text: string; answer: string; when?: string[] };
/** Order puzzle (rebuilt document). The answer is checked server-side; the client sends fragment ids. */
export type FragmentPuzzle = { id: string; type: 'order'; prompt: string; fragments: Array<{ id: string; text: string }>; answerOrder: string[]; plaintext: string; purpose?: string };
/** Substitution cipher. The answer is checked server-side; the client sends decoded text. */
export type CipherPuzzle = { type: 'substitution'; title: string; prompt: string; table: Record<string, string>; ciphertext: string; plaintext: string; wordSeparator?: string; answerRule?: string; purpose?: string; requiresEvidence?: string };
/** An interactive puzzle inside a case. Server-authoritative: the client sends an arrangement, the server checks it
 *  and, when it is right, records the puzzle as solved and puts `finding` (an evidence card with `unlockedBy` = this id) in the notebook.
 *  The finding is made only of facts already in the case's evidence. */
export type CasePuzzle = {
  id: string; kind: 'timeline' | 'docs' | 'marks' | 'seals' | 'scale' | 'inn' | 'confront' | 'board'; title: string; prompt: string; requiresEvidence: string[]; hints: string[];
  /** timeline only */ events?: Array<{ id: string; text: string }>; order?: string[]; success: string; finding: string;
};
export type CampaignChoice = { id: string; prompt: string; options: Array<{ label: string; setsFlag: string }> };
export type CampaignMeta = { arc: string; requires: string[]; sets: string[]; choice?: CampaignChoice };
/** A conceptual reminder pointing at earlier Book pages. Never evidence, never part of the solution. */
export type WisdomNote = { fromPages: number[]; theme: string; text: string; notEvidence: boolean; note: string };

export type MysteryCase = {
  id: string; title: string; subtitle: string; fiction: string; setting: string; intro: string;
  questionBudget: number; maxSupport: number; maxContradictions: number;
  characters: Array<{ id: string; name: string; role: string; blurb: string }>;
  evidence: CaseEvidence[];
  questions: CaseQuestion[];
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
  fragmentPuzzle?: FragmentPuzzle;
  cipher?: CipherPuzzle;
  puzzles?: CasePuzzle[];
  campaign?: CampaignMeta;
  /** Design note describing how the proverb shapes the mechanics. Not shown to players as a hint. */
  mechanic?: unknown;
  wisdomNote?: WisdomNote;
  /** "What you learned" line, shown on the ruling screen and the recovered Book page. Case flavor only, never scored. */
  learned?: string;
  /** On-request Hoot prompt naming a kind of deception. Never evidence, never scored. */
  lens?: { kind: string; text: string; step?: string; notEvidence: true };
};

/** Campaign flags active for a session. Ranked/daily/personal-random play never sets any. */
export type Flags = ReadonlySet<string>;
export const NO_FLAGS: Flags = new Set<string>();
const active = (when: string[] | undefined, flags: Flags): boolean => !when || when.every((f) => flags.has(f));
export const activeEvidence = (c: MysteryCase, flags: Flags): CaseEvidence[] => c.evidence.filter((e) => active(e.when, flags));
export const activeQuestions = (c: MysteryCase, flags: Flags): CaseQuestion[] => c.questions.filter((q) => active(q.when, flags));

/** All distinct flag names referenced by `when` clauses in a case. */
export function whenFlags(c: MysteryCase): string[] {
  const out = new Set<string>();
  for (const e of c.evidence) for (const f of e.when ?? []) out.add(f);
  for (const q of c.questions) for (const f of q.when ?? []) out.add(f);
  return [...out].sort();
}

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

  for (const pz of c.puzzles ?? []) {
    const f = c.evidence.find((e) => e.id === pz.finding);
    if (!f) p.push(`puzzle ${pz.id}: finding card missing`);
    else if (f.unlockedBy !== pz.id) p.push(`puzzle ${pz.id}: finding card is not unlockedBy this puzzle`);
    for (const id of pz.requiresEvidence) if (!evIds.has(id)) p.push(`puzzle ${pz.id}: requiresEvidence ${id} unknown`);
    if (pz.kind === 'timeline') {
      const ev = pz.events ?? [], od = pz.order ?? [];
      if (new Set(ev.map((e) => e.id)).size !== ev.length || od.length !== ev.length || od.some((id) => !ev.some((e) => e.id === id))) p.push(`puzzle ${pz.id}: order does not match events`);
    } else if (!v3Public(pz.kind)) p.push(`puzzle ${pz.id}: no key file for ${pz.kind}`);
    if (c.solution.decisive.includes(`e:${pz.finding}`)) p.push(`puzzle ${pz.id}: the finding card must not be decisive`);
  }
  for (const e of c.evidence) if (e.unlockedBy && !(c.puzzles ?? []).some((pz) => pz.id === e.unlockedBy)) p.push(`evidence ${e.id}: unlockedBy unknown puzzle`);

  // Campaign fields.
  const optionalIds = new Set(c.evidence.filter((e) => e.optional).map((e) => `e:${e.id}`));
  for (const e of c.evidence) {
    if (e.setsFlag && !e.optional) p.push(`evidence ${e.id} sets a flag but is not optional`);
    if (e.optional && !e.setsFlag) p.push(`optional evidence ${e.id} sets no flag`);
  }
  for (const r of c.solution.decisive) if (optionalIds.has(r)) p.push(`optional card ${r} is decisive`);
  for (const k of c.solution.contradictions) for (const pr of k.pairs) for (const r of pr) if (optionalIds.has(r)) p.push(`optional card ${r} in contradiction ${k.id}`);
  for (const r of Object.keys(c.solution.missed)) if (optionalIds.has(r)) p.push(`optional card ${r} has a missed-lead text`);
  const whenItem = new Map<string, string[]>();
  for (const e of c.evidence) if (e.when) whenItem.set(`e:${e.id}`, e.when);
  for (const q of c.questions) if (q.when) whenItem.set(`q:${q.id}`, q.when);
  if (whenItem.size) {
    // Per the campaign solvability rule: decisive refs must be unconditional, and every
    // contradiction needs at least one pair that works no matter which flags are set.
    for (const r of c.solution.decisive) if (whenItem.has(r)) p.push(`decisive ref ${r} is flag-gated`);
    for (const k of c.solution.contradictions) {
      const free = k.pairs.some((pr) => pr.every((r) => !whenItem.has(r)));
      if (!free) p.push(`contradiction ${k.id} has no unconditional pair`);
    }
  }
  const fp = c.fragmentPuzzle;
  if (fp) {
    const ids = fp.fragments.map((f) => f.id).sort();
    const ans = [...fp.answerOrder].sort();
    if (ids.length !== ans.length || ids.some((x, i) => x !== ans[i])) p.push(`fragmentPuzzle ${fp.id}: answerOrder does not match fragment ids`);
    if (new Set(ids).size !== ids.length) p.push(`fragmentPuzzle ${fp.id}: duplicate fragment id`);
    const joined = fp.answerOrder.map((id) => fp.fragments.find((f) => f.id === id)!.text.trim()).join(' ').replace(/\s+/g, ' ');
    if (joined.toLowerCase() !== fp.plaintext.trim().replace(/\s+/g, ' ').toLowerCase()) p.push(`fragmentPuzzle ${fp.id}: fragments in answerOrder do not read as the plaintext`);
  }
  if (c.cipher) {
    const cp = c.cipher;
    const letters = cp.plaintext.replace(/[^A-Za-z]/g, '').toUpperCase();
    for (const ch of letters) if (!cp.table[ch]) p.push(`cipher: plaintext letter ${ch} missing from the table`);
    const inv = new Map(Object.entries(cp.table).map(([k, v]) => [v, k]));
    const sep = cp.wordSeparator ?? ' ';
    const decoded = cp.ciphertext.split(sep).map((w) => [...w].map((g) => inv.get(g) ?? '?').join('')).join(' ');
    if (decoded.toUpperCase() !== cp.plaintext.toUpperCase()) p.push(`cipher: ciphertext does not decode to the plaintext (got "${decoded}")`);
    if (cp.requiresEvidence && !c.evidence.some((e) => e.id === cp.requiresEvidence)) p.push(`cipher: requiresEvidence ${cp.requiresEvidence} is not an evidence id`);
  }
  if (c.lens && (c.lens.notEvidence !== true || !c.lens.text.trim() || !c.lens.kind.trim())) p.push('lens must carry notEvidence: true, a kind and text');
  if (c.lens?.step !== undefined) {
    const st = c.lens.step.toLowerCase();
    if (!st.trim()) p.push('lens.step must not be empty');
    for (const ch of c.characters) if (st.includes(ch.name.toLowerCase()) || st.includes(ch.id.toLowerCase())) p.push(`lens.step must not name a character (${ch.name})`);
  }
  if (c.wisdomNote && c.wisdomNote.notEvidence !== true) p.push('wisdomNote must carry notEvidence: true');
  if (c.campaign) {
    if (!Array.isArray(c.campaign.requires) || !Array.isArray(c.campaign.sets)) p.push('campaign requires/sets must be arrays');
    if (c.campaign.choice) {
      const fs = c.campaign.choice.options.map((o) => o.setsFlag);
      if (new Set(fs).size !== fs.length || fs.some((f) => !f)) p.push(`campaign choice ${c.campaign.choice.id}: bad setsFlag list`);
    }
  }
  return p;
}

/** Deterministic seeded shuffle (mulberry32). Same seed, same order; used so no player
 *  always sees the correct option in the same position. */
export function shuffled<T>(items: readonly T[], seed: number): T[] {
  let t = seed >>> 0;
  const rnd = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}

export function toPublic(c: MysteryCase, flags: Flags = NO_FLAGS, seed?: number, session?: MysterySession): PublicMystery {
  const unlocked = (e: CaseEvidence) => !e.unlockedBy || session?.puzzles?.[e.unlockedBy] === true;
  const verdicts = seed === undefined ? c.verdicts : shuffled(c.verdicts, seed ^ 0x9e3779b9);
  const reasons = seed === undefined ? c.reasons : shuffled(c.reasons, seed ^ 0x85ebca6b);
  return {
    id: c.id, title: c.title, subtitle: c.subtitle, fiction: c.fiction, setting: c.setting, intro: c.intro,
    questionBudget: c.questionBudget, maxSupport: c.maxSupport, maxContradictions: c.maxContradictions,
    characters: c.characters,
    ...(c.lens ? { lens: { kind: c.lens.kind, text: c.lens.text, ...(c.lens.step ? { step: c.lens.step } : {}) } } : {}),
    evidence: activeEvidence(c, flags).filter(unlocked).map(({ id, title, kind, glance, hotspot }) => (hotspot ? { id, title, kind, glance, hotspot } : { id, title, kind, glance })),
    questions: activeQuestions(c, flags).map(({ id, characterId, text }) => ({ id, characterId, text })),
    verdicts, reasons,
    ...(c.puzzles?.length ? { puzzles: c.puzzles.map((pz) => ({ id: pz.id, kind: pz.kind, title: pz.title, prompt: pz.prompt, requiresEvidence: pz.requiresEvidence, finding: pz.finding, hints: pz.hints, ...(pz.kind === 'timeline' ? { events: timelinePublic({ id: pz.id, purpose: '', hints: pz.hints, events: pz.events ?? [], order: pz.order ?? [] }, `${c.id}|${pz.id}`).events } : { spec: (pz.requiresEvidence.every((id) => session?.inspected.includes(id)) ? specFor(pz.kind, session) : null) as never }) })) } : {}),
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

export function ask(c: MysteryCase, s: MysterySession, questionId: string, flags: Flags = NO_FLAGS): Step {
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  const ref = `q:${questionId}`;
  const entry = entryFor(c, ref);
  if (!entry || !active(c.questions.find((q) => q.id === questionId)?.when, flags)) return { ok: false, message: 'unknown question' };
  const existing = s.notebook.find((n) => n.ref === ref);
  if (existing) return { ok: true, session: s, entry: existing }; // repeat asks are free, never double-charged
  if (s.questionsLeft <= 0) return { ok: false, message: 'no questions left' };
  const next = { ...s, asked: [...s.asked, questionId], questionsLeft: s.questionsLeft - 1, notebook: [...s.notebook, entry] };
  return { ok: true, session: next, entry };
}

export function inspect(c: MysteryCase, s: MysterySession, evidenceId: string, flags: Flags = NO_FLAGS): Step {
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  const ref = `e:${evidenceId}`;
  const entry = entryFor(c, ref);
  const item = c.evidence.find((e) => e.id === evidenceId);
  if (!entry || !active(item?.when, flags)) return { ok: false, message: 'unknown evidence' };
  if (item?.unlockedBy && s.puzzles?.[item.unlockedBy] !== true) return { ok: false, message: 'unknown evidence' };
  const existing = s.notebook.find((n) => n.ref === ref);
  if (existing) return { ok: true, session: s, entry: existing };
  return { ok: true, session: { ...s, inspected: [...s.inspected, evidenceId], notebook: [...s.notebook, entry] }, entry };
}


/** Puzzle solving is server-authoritative: the client sends fragment ids or decoded text, never a "solved" flag.
 *  A solved puzzle records `puzzles[id] = true` in the session and returns its plaintext as a reveal.
 *  The reveal is not a notebook entry and can never be cited as evidence. */
export type PuzzleResult = { ok: true; session: MysterySession; reveal: string } | { ok: false; message: string };
const solved = (s: MysterySession, id: string): boolean => s.puzzles?.[id] === true;
const markSolved = (s: MysterySession, id: string): MysterySession => ({ ...s, puzzles: { ...(s.puzzles ?? {}), [id]: true } });

export function solveFragmentPuzzle(c: MysteryCase, s: MysterySession, order: string[]): PuzzleResult {
  const fp = c.fragmentPuzzle;
  if (!fp) return { ok: false, message: 'this case has no fragment puzzle' };
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  if (solved(s, fp.id)) return { ok: true, session: s, reveal: fp.plaintext };
  const norm = (a: string[]) => a.map((x) => x.trim()).join('|');
  if (norm(order) !== norm(fp.answerOrder)) return { ok: false, message: 'the pieces do not read as one sentence yet' };
  return { ok: true, session: markSolved(s, fp.id), reveal: fp.plaintext };
}

export function solveCipher(c: MysteryCase, s: MysterySession, text: string): PuzzleResult {
  const cp = c.cipher;
  if (!cp) return { ok: false, message: 'this case has no cipher' };
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  const id = `cipher-${c.id}`;
  if (solved(s, id)) return { ok: true, session: s, reveal: cp.plaintext };
  if (cp.requiresEvidence && !s.inspected.includes(cp.requiresEvidence)) return { ok: false, message: 'inspect the related evidence first' };
  const norm = (t: string) => t.trim().replace(/\s+/g, ' ').toUpperCase();
  if (norm(text) !== norm(cp.plaintext)) return { ok: false, message: 'that is not what the signs say' };
  return { ok: true, session: markSolved(s, id), reveal: cp.plaintext };
}

export type PuzzleSolve = { ok: true; session: MysterySession; solved: boolean; message: string; detail?: unknown; entry?: NotebookEntry; card?: { id: string; title: string; kind: string; glance: string } } | { ok: false; message: string };
/** Check an arrangement for a case puzzle. A wrong answer changes nothing and costs nothing. */
export function solvePuzzle(c: MysteryCase, s: MysterySession, puzzleId: string, answer: unknown): PuzzleSolve {
  const pz = c.puzzles?.find((x) => x.id === puzzleId);
  if (!pz) return { ok: false, message: 'this case has no such puzzle' };
  if (s.done) return { ok: false, message: 'the verdict is already delivered' };
  const card = c.evidence.find((e) => e.id === pz.finding);
  if (!card) return { ok: false, message: 'puzzle misconfigured' };
  const pub = { id: card.id, title: card.title, kind: card.kind, glance: card.glance };
  const have = s.notebook.find((n) => n.ref === `e:${card.id}`);
  if (solved(s, pz.id)) return { ok: true, session: s, solved: true, message: pz.success, ...(have ? { entry: have } : {}), card: pub };
  const missing = pz.requiresEvidence.filter((id) => !s.inspected.includes(id));
  if (missing.length) return { ok: false, message: 'Look at the related evidence first: ' + missing.map((id) => c.evidence.find((e) => e.id === id)?.title ?? id).join(', ') + '.' };
  let det: unknown;
  if (pz.kind !== 'timeline') {
    if (pz.kind === 'confront') {
      const ch = (answer as { challenges?: Array<{ evidence?: string }> } | null)?.challenges;
      if (Array.isArray(ch) && ch.some((x) => typeof x?.evidence !== 'string' || !s.inspected.includes(x.evidence))) return { ok: false, message: 'You can only lay down evidence you have inspected.' };
    }
    const boardCards = pz.kind === 'board' ? (v3Public('board') as { cards: Array<{ id: string; caseId: string }> }).cards : null;
    if (pz.kind === 'scale') {
      // Fair anti-guessing: a final pick is only judged for a weight the player has actually
      // had on the scale. No lockout and no penalty — the scale always answers.
      const a = answer as { weigh?: { left?: unknown; right?: unknown }; pick?: unknown } | null;
      if (a && typeof a === 'object' && !Array.isArray(a) && 'pick' in a && typeof a.pick === 'string') {
        const weighed = new Set(s.weighs?.[pz.id] ?? []);
        if (!weighed.has(a.pick)) return { ok: true, session: s, solved: false, message: 'Weigh that one against its reference first. The bench names no weight it has not seen on the scale.' };
      }
    }
    const v = v3Check(pz.kind, answer, boardCards ? new Set(boardCards.filter((x) => boardSeen(x, s)).map((x) => x.id)) : undefined);
    if (!v.correct) {
      let out = s;
      if (pz.kind === 'scale' && !(v.detail as { malformed?: boolean } | undefined)?.malformed) {
        const a = answer as { weigh?: { left?: unknown; right?: unknown } } | null;
        const ids = a && typeof a === 'object' && a.weigh && Array.isArray(a.weigh.left) && Array.isArray(a.weigh.right)
          ? [...a.weigh.left, ...a.weigh.right].filter((x): x is string => typeof x === 'string') : [];
        if (ids.length) out = { ...s, weighs: { ...(s.weighs ?? {}), [pz.id]: [...new Set([...(s.weighs?.[pz.id] ?? []), ...ids])] } };
      }
      return { ok: true, session: out, solved: false, message: v.message ?? '', ...(v.detail !== undefined ? { detail: v.detail } : {}) };
    }
    det = v.detail;
  } else {
  const r = timelineCheck({ id: pz.id, purpose: '', hints: pz.hints, events: pz.events ?? [], order: pz.order ?? [] }, answer);
  if (!r.correct) return { ok: true, session: s, solved: false, message: r.firstWrongIndex >= 0 ? 'The records do not agree with that order yet. Look again at the time each one names.' : 'Put every record in the order its own time gives.' };
  }
  const entry = entryFor(c, `e:${card.id}`)!;
  const next = markSolved({ ...s, inspected: [...s.inspected, card.id], notebook: [...s.notebook, entry] }, pz.id);
  return { ok: true, session: next, solved: true, message: pz.success, entry, card: pub, ...(det !== undefined ? { detail: det } : {}) };
}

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
  const verdictCorrect = req.verdictId === sol.verdictId;
  const scored = scoreDeduction(sol, known, { verdictId: req.verdictId, reasonId: req.reasonId, support, contradictions: req.contradictions }, { hintsUsed: s.hintsUsed ?? 0 });
  if (!scored.ok) return { ok: false, message: scored.message };
  const { verdictTier: _vt, citedDecisive: _cd, hintsUsed: _hu, hintPenalty: _hp, tier: _t, ...breakdown } = scored.score;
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
    truth: sol.truth, proverb: c.proverb, explanation: c.explanation, learned: c.learned, missedLeads,
    genuineContradictions: sol.contradictions.map((k) => k.summary),
  };
  return { ok: true, session: { ...s, done: true }, reveal };
}
