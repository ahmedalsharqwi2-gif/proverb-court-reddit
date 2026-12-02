/**
 * Deduction scoring, difficulty and Hoot board hints. Pure and deterministic.
 * Total stays out of 100, the same scale as the current engine, so existing boards and ranks stay comparable.
 * It does not edit or replace SCORING in the engine: the integrator calls scoreDeduction in place of the inline math in deliver().
 */
import type { Ref, ScoreBreakdown } from './mystery-types.ts';
import type { Board, Submission } from './deduction.ts';

// ---------- difficulty ----------
export type Tier = 'gentle' | 'standard' | 'sharp';
export type PlayMode = 'daily' | 'weekly' | 'personal' | 'campaign';

/**
 * Presentation and help only. A tier never changes: the solution, the evidence, the questions, the verdict and reason lists,
 * the point values, or the order they are shown in. See DIFFICULTY_NEVER_CHANGES below (tested).
 */
export const DIFFICULTY: Record<Tier, { label: string; maxHints: number; unreadMarkers: boolean; blurb: string }> = {
  gentle: { label: 'Gentle', maxHints: 3, unreadMarkers: true, blurb: 'Up to 3 hints, and a dot marks objects you have not opened.' },
  standard: { label: 'Standard', maxHints: 2, unreadMarkers: true, blurb: 'Up to 2 hints, and a dot marks objects you have not opened.' },
  sharp: { label: 'Sharp', maxHints: 1, unreadMarkers: false, blurb: 'One hint, and nothing marks what you have not opened.' },
};
export const DIFFICULTY_NEVER_CHANGES = ['solution', 'evidence', 'questions', 'verdicts', 'reasons', 'points', 'order'] as const;

/** Shared competitions are always Standard, whatever the client asks for. Personal and campaign play may pick. */
export function effectiveTier(mode: PlayMode, requested: unknown): Tier {
  if (mode === 'daily' || mode === 'weekly') return 'standard';
  return requested === 'gentle' || requested === 'sharp' ? requested : 'standard';
}

// ---------- hint accounting (server-authoritative counter) ----------
export const HINT_RULES = { freeHints: 1, cost: 2, maxPenalty: 6 } as const;
export type HintDecision = { allowed: true; level: 1 | 2 | 3; cost: number } | { allowed: false; reason: string };
/** hintsUsed is the server-stored count for this player and case. The client never supplies it or the level. */
export function hintDecision(tier: Tier, hintsUsed: number): HintDecision {
  const used = Number.isInteger(hintsUsed) && hintsUsed >= 0 ? hintsUsed : 0;
  if (used >= DIFFICULTY[tier].maxHints) return { allowed: false, reason: 'no hints left at this level' };
  return { allowed: true, level: (Math.min(used, 2) + 1) as 1 | 2 | 3, cost: used >= HINT_RULES.freeHints ? HINT_RULES.cost : 0 };
}
export const hintPenalty = (hintsUsed: number): number =>
  Math.min(HINT_RULES.maxPenalty, HINT_RULES.cost * Math.max(0, Math.floor(hintsUsed) - HINT_RULES.freeHints));

// ---------- scoring ----------
export const DEDUCTION_SCORING = {
  verdict: { verified: 50, partial: 38, uncited: 25, guess: 15, wrong: 0 },
  reason: 15, contradictions: 15, evidence: 20,
  minDecisiveForVerdict: 2, wrongPairCost: 4, wrongSupportWeight: 0.5, uncitedReasoningFactor: 0.5,
} as const;

/** Structural subset of MysteryCase.solution. The engine's solution object satisfies it as is. */
export type DeductionSolution = {
  verdictId: string; reasonId: string; decisive: readonly Ref[];
  contradictions: ReadonlyArray<{ id: string; pairs: ReadonlyArray<readonly [Ref, Ref]> }>;
};
export type VerdictTier = 'verified' | 'partial' | 'uncited' | 'guess' | 'wrong';
export type DeductionScore = ScoreBreakdown & { verdictTier: VerdictTier; citedDecisive: number; hintsUsed: number; hintPenalty: number; tier: Tier };

const sameSet = (a: readonly [Ref, Ref], b: readonly [Ref, Ref]) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);

/**
 * Rules:
 *  1. Full verdict points (50) need a correct verdict AND at least 2 decisive items cited in the submission's support.
 *     Cite 1 decisive item: 38. Cite none but hold 2+ decisive items: 25. Right answer with almost nothing found: 15 (a guess).
 *  2. Full reasoning points (reason 15 + clashes 15) need at least 1 decisive item cited. With none cited both halves are halved.
 *  3. Evidence (20) and clash scoring work as in the current engine: wrong or repeated pairs cost 4 each, a wrong citation takes half an item.
 *  4. Hints: the first is free, each later one costs 2, capped at 6 off the total. Never below 0.
 *  5. Tier changes nothing here. The same submission scores the same at every tier.
 * `known` is the server's notebook for this player; every cited ref and pair must be in it or this returns an error.
 */
export function scoreDeduction(
  sol: DeductionSolution, known: ReadonlySet<Ref>, req: Submission, opts: { hintsUsed?: number; tier?: Tier } = {},
): { ok: true; score: DeductionScore } | { ok: false; message: string } {
  const S = DEDUCTION_SCORING;
  const support = [...new Set(req.support)];
  if (support.length !== req.support.length || support.some((r) => !known.has(r))) return { ok: false, message: 'you can only cite what you have discovered' };
  for (const [a, b] of req.contradictions) if (a === b || !known.has(a) || !known.has(b)) return { ok: false, message: 'invalid contradiction' };
  const hintsUsed = Math.max(0, Math.floor(opts.hintsUsed ?? 0));

  const decisiveKnown = sol.decisive.filter((r) => known.has(r)).length;
  const citedDecisive = support.filter((r) => sol.decisive.includes(r)).length;
  const need = Math.min(S.minDecisiveForVerdict, sol.decisive.length);
  const right = req.verdictId === sol.verdictId;
  const verdictTier: VerdictTier = !right ? 'wrong' : citedDecisive >= need ? 'verified' : citedDecisive >= 1 ? 'partial' : decisiveKnown >= need ? 'uncited' : 'guess';
  const verdict = S.verdict[verdictTier];
  const verdictNote = {
    wrong: 'Not the right verdict.',
    verified: 'Right verdict, proven with the evidence you cited.',
    partial: 'Right verdict, but only one decisive item is cited. Partial marks.',
    uncited: 'Right verdict, but you cited none of the decisive evidence you held. Cite what proves it.',
    guess: 'Right verdict, but you found too little of the decisive evidence for it to count as a deduction.',
  }[verdictTier];

  const f = citedDecisive >= 1 ? 1 : S.uncitedReasoningFactor;
  const reasonPoints = Math.floor((req.reasonId === sol.reasonId ? S.reason : 0) * f);
  const found = new Set<string>(); let wrong = 0;
  for (const pair of req.contradictions) {
    const g = sol.contradictions.find((k) => k.pairs.some((pp) => sameSet(pp, pair)));
    if (g && !found.has(g.id)) found.add(g.id); else wrong += 1;
  }
  const perGroup = sol.contradictions.length ? S.contradictions / sol.contradictions.length : 0;
  const contradictionPoints = Math.floor(Math.max(0, Math.round(perGroup * found.size - S.wrongPairCost * wrong)) * f);
  const correctSupport = citedDecisive;
  const evidence = sol.decisive.length ? Math.max(0, Math.round((S.evidence * (correctSupport - S.wrongSupportWeight * (support.length - correctSupport))) / sol.decisive.length)) : 0;

  const penalty = hintPenalty(hintsUsed);
  const reasoning = reasonPoints + contradictionPoints;
  const total = Math.max(0, Math.min(100, verdict + reasoning + evidence - penalty));
  return {
    ok: true,
    score: {
      verdict, verdictMax: S.verdict.verified, verdictNote,
      reasoning, reasoningMax: S.reason + S.contradictions, reasonPoints, contradictionPoints,
      evidence, evidenceMax: S.evidence, total,
      contradictionsFound: found.size, contradictionsTotal: sol.contradictions.length,
      decisiveFound: decisiveKnown, decisiveTotal: sol.decisive.length, xp: total,
      verdictTier, citedDecisive, hintsUsed, hintPenalty: penalty, tier: opts.tier ?? 'standard',
    },
  };
}

/** Shared-board ranking: higher total, then fewer hints, then earlier delivery. Deterministic, never reads the tier. */
export function compareRanks(a: { total: number; hintsUsed: number; at: number }, b: { total: number; hintsUsed: number; at: number }): number {
  return b.total - a.total || a.hintsUsed - b.hintsUsed || a.at - b.at;
}

// ---------- Hoot hints ----------
/** Public data only. Nothing here comes from the solution. */
export type HintView = {
  evidence: ReadonlyArray<{ id: string; title: string }>;
  questions: ReadonlyArray<{ id: string; characterId: string; text: string }>;
  characters: ReadonlyArray<{ id: string; name: string }>;
  known: ReadonlySet<Ref>;
};
export type Hint = { level: 1 | 2 | 3; text: string; pose: 'hoot-thinking' | 'hoot-examine' | 'hoot-notebook' };

/**
 * Hoot's hint. It only reads the player's own board and the public case, so it can only point at process and at
 * things the player already holds. It never names a verdict, a reason, a contradiction or a decisive clue.
 * Level 1 is a nudge, 2 narrows to a kind of move, 3 names the player's own unchecked items. Level comes from the server counter.
 */
export function boardHint(v: HintView, b: Board, level: 1 | 2 | 3): Hint {
  const knownQ = v.questions.filter((q) => v.known.has(`q:${q.id}`));
  const knownE = v.evidence.filter((e) => v.known.has(`e:${e.id}`));
  const unread = v.evidence.filter((e) => !v.known.has(`e:${e.id}`));
  const lead = b.hypotheses.find((h) => h.id === b.leading && h.status === 'open') ?? null;
  const marks = b.links.filter((l) => l.kind === 'contradicts').length;
  const backed = new Set(b.links.filter((l) => l.kind === 'backs').map((l) => l.a));
  const unbacked = knownQ.filter((q) => !backed.has(`q:${q.id}`));
  const byWho = new Map<string, number>();
  for (const q of knownQ) byWho.set(q.characterId, (byWho.get(q.characterId) ?? 0) + 1);
  const talker = [...byWho.entries()].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).find(([, n]) => n >= 2);
  const talkerName = talker ? v.characters.find((c) => c.id === talker[0])?.name : undefined;
  const h = (text: string, pose: Hint['pose'] = 'hoot-thinking'): Hint => ({ level, text, pose });

  if (level === 1) {
    if (!lead) return h('Start with an idea you can test. Form one on the Theories tab, then look for what backs it up.');
    if (lead.support.length === 0) return h('Your leading idea has nothing behind it yet. Cite what you actually found.', 'hoot-notebook');
    if (unread.length > 0) return h(`${unread.length === 1 ? 'One object is' : `${unread.length} objects are`} still unopened. Objects cannot talk, but they can disagree with people.`, 'hoot-examine');
    if (knownQ.length >= 2 && marks === 0) return h('Read two statements side by side. Do they describe the same moment in the same way?', 'hoot-notebook');
    return h('Check that each citation really backs your idea, and does not just sit near it.');
  }
  if (level === 2) {
    if (talkerName && b.lanes.length === 0) return h(`${talkerName} has given you more than one statement. Put them in order on a timeline, then compare with another timeline.`, 'hoot-notebook');
    if (unbacked.length > 0 && knownE.length > 0) return h('A statement with no object behind it is only a claim. Link one to something you can open.', 'hoot-examine');
    if (lead && lead.support.length > 0 && lead.support.every((r) => r.startsWith('q:')) && knownE.length > 0) return h('Everything you cite is something a person said. An object can back or break a statement.', 'hoot-examine');
    if (b.hypotheses.some((x) => x.status === 'rejected')) return h('You set an idea aside. Re-read what you rejected it for, and check that reason is still true.');
    return h('Try the other direction: what would have to be true for your idea to be wrong, and have you looked for it?');
  }
  const names = unbacked.slice(0, 2).map((q) => `"${q.text}"`);
  if (names.length > 0) return h(`These statements of yours have no object linked yet: ${names.join(' and ')}. Which object could settle one of them?`, 'hoot-examine');
  if (unread.length > 0) return h(`Unopened: ${unread.slice(0, 2).map((e) => e.title).join(', ')}. Open one before you decide.`, 'hoot-examine');
  return h('You have linked everything you hold. Now ask of each link: could both sides still be true?', 'hoot-notebook');
}
