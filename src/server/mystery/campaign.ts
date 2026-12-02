/** Season One campaign: "The Secrets of the Old City". Pure functions over the campaign spec and case files.
 *  Campaign cases live ONLY here: never in the ranked, daily or personal random pools.
 *  Flags, Seal Marks, choices, the palace gate, endings and Book mastery are computed deterministically
 *  from the player's CampaignProgress; nothing here trusts client-supplied state. */
import {
  activeEvidence, activeQuestions, validateCase, whenFlags,
} from './engine.ts';
import type { Flags, MysteryCase } from './engine.ts';
import { emptyCampaign, migrateCampaign } from '../../shared/campaign-types.ts';
import type { CampaignCaseResult, CampaignProgress } from '../../shared/campaign-types.ts';
export { emptyCampaign, migrateCampaign };
export type { CampaignCaseResult, CampaignProgress };

import specJson from './campaign/campaign.json' with { type: 'json' };
import c122 from './campaign/mystery-122.json' with { type: 'json' };
import cs102 from './campaign/mystery-s1-02.json' with { type: 'json' };
import cs103 from './campaign/mystery-s1-03.json' with { type: 'json' };
import cs104 from './campaign/mystery-s1-04.json' with { type: 'json' };
import cs105 from './campaign/mystery-s1-05.json' with { type: 'json' };
import c117 from './campaign/mystery-117.json' with { type: 'json' };
import cs107 from './campaign/mystery-s1-07.json' with { type: 'json' };
import cs108 from './campaign/mystery-s1-08.json' with { type: 'json' };

export type CampaignStep = {
  n: number; caseId: string; location: string;
  requires: string[]; sets: string[]; seal: string; choice?: string; usesFlags?: string[];
  page: { number: number; title: string }; theme: string; themes: string[];
};
export type CampaignChoiceSpec = { id: string; after: string; options: Array<{ setsFlag: string; label: string }>; exactlyOne: boolean };
export type CampaignEnding = { key: string; requires: { verdict: string; flags: string[] }; name: string; text: string };
export type PalaceGate = { flag: string; rule: string; note: string };
export type CampaignSpec = {
  id: string; title: string; order: CampaignStep[]; palaceGate: PalaceGate;
  choices: CampaignChoiceSpec[]; endings: CampaignEnding[]; wrongVerdict: string;
  book: { name: string; rule: string };
  mastery: { states: string[]; rules: Array<{ state: string; when: string }>; note: string };
};

export const CAMPAIGN: CampaignSpec = specJson as unknown as CampaignSpec;
export const CAMPAIGN_CASES: Record<string, MysteryCase> = Object.fromEntries(
  [c122, cs102, cs103, cs104, cs105, c117, cs107, cs108].map((c) => [(c as { id: string }).id, c as unknown as MysteryCase]),
);
export const campaignCase = (id: string): MysteryCase | undefined => CAMPAIGN_CASES[id];

export const flagSet = (p: CampaignProgress): Flags => new Set(Object.keys(p.flags).filter((k) => p.flags[k]));

/** Which step a player may play next, and why others are locked. */
export type CampaignStepView = {
  n: number; caseId: string; location: string; title: string;
  page: { number: number; title: string }; theme: string;
  state: 'done' | 'available' | 'locked'; missing: string[];
  choicePending: string | null;
};
export function campaignView(p: CampaignProgress): { steps: CampaignStepView[]; sealsFound: number; sealsPossible: number; palaceOpen: boolean; ending: CampaignEnding | null } {
  const flags = flagSet(p);
  const sealsPossible = CAMPAIGN.order.filter((s) => s.seal !== 'seal_8').length; // seal_8 is a bonus, not counted for the gate
  const sealsFound = CAMPAIGN.order.filter((s) => s.seal !== 'seal_8' && flags.has(s.seal)).length;
  const steps = CAMPAIGN.order.map((s) => {
    const c = CAMPAIGN_CASES[s.caseId];
    const done = Boolean(p.solved[s.caseId]?.correct);
    const missing = s.requires.filter((f) => !flags.has(f));
    const choicePending = done && s.choice && !p.choices[s.choice] ? s.choice : null;
    return {
      n: s.n, caseId: s.caseId, location: s.location, title: c?.title ?? s.caseId,
      page: s.page, theme: s.theme,
      state: done ? 'done' : missing.length ? 'locked' : 'available',
      missing, choicePending,
    } satisfies CampaignStepView;
  });
  const finale = CAMPAIGN.order[CAMPAIGN.order.length - 1]!;
  const finaleResult = p.solved[finale.caseId];
  const ending = finaleResult?.correct ? endingFor(flags, CAMPAIGN_CASES[finale.caseId]!.solution.verdictId) : null;
  return { steps, sealsFound, sealsPossible, palaceOpen: flags.has(CAMPAIGN.palaceGate.flag), ending };
}

/** The palace gate rule: set when at least 4 of seal_1..seal_7 are set at the time case 7 is solved. */
export function maybeOpenPalace(p: CampaignProgress): CampaignProgress {
  if (p.flags[CAMPAIGN.palaceGate.flag]) return p;
  const gate = CAMPAIGN.order.filter((s) => s.seal !== 'seal_8' && p.flags[s.seal]).length;
  if (gate < 4) return p;
  return { ...p, flags: { ...p.flags, [CAMPAIGN.palaceGate.flag]: true } };
}

/** Record a solved campaign case (correct verdict), set its `sets` flags and evaluate the palace gate. */
export function recordSolved(p: CampaignProgress, caseId: string, correctReason: boolean, at: string): CampaignProgress | null {
  const step = CAMPAIGN.order.find((s) => s.caseId === caseId);
  if (!step || p.solved[caseId]) return null;
  const flags = { ...p.flags };
  for (const f of step.sets) flags[f] = true;
  const next: CampaignProgress = { ...p, flags, solved: { ...p.solved, [caseId]: { correct: true, correctReason, at } } };
  return maybeOpenPalace(next);
}

/** Inspecting an optional Seal Mark card sets its flag (and may open the palace later). */
export function recordSeal(p: CampaignProgress, caseId: string, evidenceId: string): CampaignProgress | null {
  const c = CAMPAIGN_CASES[caseId];
  const card = c?.evidence.find((e) => e.id === evidenceId && e.optional && e.setsFlag);
  if (!card) return null;
  // Replays must be able to open the palace: the gate is any 4 of seal_1..seal_7,
  // whenever they are collected.
  return maybeOpenPalace({ ...p, flags: { ...p.flags, [card.setsFlag!]: true } });
}

/** A campaign choice is exactly-one and permanent. */
export function applyChoice(p: CampaignProgress, choiceId: string, setsFlag: string): CampaignProgress | null {
  const spec = CAMPAIGN.choices.find((x) => x.id === choiceId);
  if (!spec || p.choices[choiceId]) return null;
  if (!spec.options.some((o) => o.setsFlag === setsFlag)) return null;
  if (!p.solved[spec.after]?.correct) return null; // only after the case is solved
  return { ...p, flags: { ...p.flags, [setsFlag]: true }, choices: { ...p.choices, [choiceId]: setsFlag } };
}

export const openNote = (p: CampaignProgress, caseId: string): CampaignProgress =>
  CAMPAIGN_CASES[caseId]?.wisdomNote && !p.notesOpened.includes(caseId)
    ? { ...p, notesOpened: [...p.notesOpened, caseId] }
    : p;

export function endingFor(flags: Flags, verdictId: string): CampaignEnding | null {
  return CAMPAIGN.endings.find((e) => e.requires.verdict === verdictId && e.requires.flags.every((f) => flags.has(f))) ?? null;
}

/** Book of Wisdom mastery per campaign page: discovered (case solved) -> understood (correct verdict + reason)
 *  -> applied (a later case whose wisdom note points at this page solved correctly, after opening that note). */
export type PageMastery = { page: number; title: string; caseId: string; state: 'undiscovered' | 'discovered' | 'understood' | 'applied' };
export function masteryFor(p: CampaignProgress): PageMastery[] {
  return CAMPAIGN.order.map((s) => {
    const res = p.solved[s.caseId];
    let state: PageMastery['state'] = 'undiscovered';
    if (res?.correct) {
      state = res.correctReason ? 'understood' : 'discovered';
      if (state === 'understood') {
        const applied = CAMPAIGN.order.some((later) => {
          if (later.n <= s.n) return false;
          const note = CAMPAIGN_CASES[later.caseId]?.wisdomNote;
          return Boolean(note?.fromPages.includes(s.page.number))
            && p.notesOpened.includes(later.caseId)
            && p.solved[later.caseId]?.correct;
        });
        if (applied) state = 'applied';
      }
    }
    return { page: s.page.number, title: s.page.title, caseId: s.caseId, state };
  });
}

/** Deep validation of the whole campaign: every case, the graph, choices, seals, the palace gate,
 *  endings, and solvability under every flag combination. Returns a list of problems (empty = valid). */
export function validateCampaign(spec: CampaignSpec = CAMPAIGN, cases: Record<string, MysteryCase> = CAMPAIGN_CASES): string[] {
  const p: string[] = [];
  for (const [id, c] of Object.entries(cases)) for (const prob of validateCase(c)) p.push(`${id}: ${prob}`);

  // Graph: order, requires/sets, pages, themes.
  const setBy = new Map<string, number>();
  const seenN = new Set<number>(); const seenPage = new Set<number>();
  for (const s of spec.order) {
    if (seenN.has(s.n)) p.push(`duplicate step number ${s.n}`);
    seenN.add(s.n);
    if (seenPage.has(s.page.number)) p.push(`duplicate page number ${s.page.number}`);
    seenPage.add(s.page.number);
    const c = cases[s.caseId];
    if (!c) { p.push(`step ${s.n}: missing case file ${s.caseId}`); continue; }
    if (!c.campaign) p.push(`step ${s.n} (${s.caseId}): case file has no campaign block`);
    if (c.campaign && (c.campaign.requires.join() !== s.requires.join() || c.campaign.sets.join() !== s.sets.join()))
      p.push(`step ${s.n} (${s.caseId}): case campaign requires/sets do not match campaign.json`);
    for (const r of s.requires) if (!setBy.has(r) && r !== spec.palaceGate.flag) p.push(`step ${s.n} (${s.caseId}): requires flag "${r}" that no earlier step sets`);
    for (const f of s.sets) setBy.set(f, s.n);
    if (!s.themes.includes(s.theme)) p.push(`step ${s.n}: primary theme not in themes list`);
    const card = c.evidence.find((e) => e.optional && e.setsFlag === s.seal);
    if (!card) p.push(`step ${s.n} (${s.caseId}): no optional card sets ${s.seal}`);
    if (s.choice) {
      const ch = spec.choices.find((x) => x.id === s.choice);
      if (!ch) p.push(`step ${s.n}: unknown choice ${s.choice}`);
      else if (ch.after !== s.caseId) p.push(`choice ${s.choice}: "after" is ${ch.after}, expected ${s.caseId}`);
      if (c.campaign?.choice?.id !== s.choice) p.push(`step ${s.n} (${s.caseId}): case campaign.choice does not match campaign.json`);
    }
    for (const f of s.usesFlags ?? []) {
      const produced = spec.choices.some((ch) => ch.options.some((o) => o.setsFlag === f));
      if (!produced) p.push(`step ${s.n} (${s.caseId}): usesFlags "${f}" is not produced by any choice`);
    }
    if (c.wisdomNote) {
      for (const pg of c.wisdomNote.fromPages) {
        const src = spec.order.find((x) => x.page.number === pg);
        if (!src) p.push(`${s.caseId}: wisdomNote fromPages ${pg} is not a page`);
        else if (src.n >= s.n) p.push(`${s.caseId}: wisdomNote points at page ${pg} from a later or same step`);
        else if (!src.themes.some((t) => s.themes.includes(t))) p.push(`${s.caseId}: wisdomNote page ${pg} shares no theme with this case`);
      }
    }
  }
  if (!spec.order.some((s) => s.requires.includes(spec.palaceGate.flag))) p.push('palaceGate flag is never required by a step');

  // Choices are exactly-one with distinct flags.
  for (const ch of spec.choices) {
    const fs = ch.options.map((o) => o.setsFlag);
    if (ch.exactlyOne && new Set(fs).size !== fs.length) p.push(`choice ${ch.id}: duplicate setsFlag`);
  }

  // Endings: the verdict id must exist in the finale; every choice-flag combination maps to exactly one ending.
  const finale = spec.order[spec.order.length - 1]!;
  const fc = cases[finale.caseId];
  if (fc) {
    for (const e of spec.endings) if (!fc.verdicts.some((v) => v.id === e.requires.verdict)) p.push(`ending ${e.key}: verdict "${e.requires.verdict}" not in ${finale.caseId}`);
    const choiceFlags = spec.choices.map((ch) => ch.options.map((o) => o.setsFlag));
    if (choiceFlags.length) {
      const combos = choiceFlags.reduce<string[][]>((acc, fs) => acc.flatMap((a) => fs.map((f) => [...a, f])), [[]]);
      for (const combo of combos) {
        const hit = spec.endings.filter((e) => combo.every((f) => e.requires.flags.includes(f)) && e.requires.flags.length === combo.length);
        if (hit.length !== 1) p.push(`flag combination ${combo.join('+')} maps to ${hit.length} endings (want 1)`);
      }
    }
  }

  // Solvability under every flag combination, for cases that use when-gated items.
  const choiceFlagsAll = spec.choices.flatMap((ch) => ch.options.map((o) => o.setsFlag));
  for (const s of spec.order) {
    const c = cases[s.caseId];
    if (!c || !whenFlags(c).length) continue;
    for (const f of whenFlags(c)) if (!(s.usesFlags ?? []).includes(f)) p.push(`${s.caseId}: when-flag "${f}" not declared in usesFlags`);
    const used = (s.usesFlags ?? []).filter((f) => choiceFlagsAll.includes(f));
    const choicesFor = spec.choices.map((ch) => ch.options.map((o) => o.setsFlag).filter((f) => used.includes(f))).filter((fs) => fs.length);
    const combos = choicesFor.length
      ? choicesFor.reduce<string[][]>((acc, fs) => acc.flatMap((a) => fs.map((f) => [...a, f])), [[]])
      : [[]];
    const perCharCounts = new Map<string, Set<number>>();
    for (const combo of combos) {
      const flags: Flags = new Set(combo);
      const qs = activeQuestions(c, flags); const ev = activeEvidence(c, flags);
      const label = `${s.caseId} [${combo.join('+') || 'no flags'}]`;
      for (const r of c.solution.decisive) {
        const id = r.slice(2);
        const ok = r.startsWith('q:') ? qs.some((q) => q.id === id) : ev.some((e) => e.id === id);
        if (!ok) p.push(`${label}: decisive ref ${r} inactive`);
      }
      for (const k of c.solution.contradictions) {
        const live = k.pairs.filter((pr) => pr.every((r) => (r.startsWith('q:') ? qs.some((q) => q.id === r.slice(2)) : ev.some((e) => e.id === r.slice(2)))));
        if (!live.length) p.push(`${label}: contradiction ${k.id} has no active pair`);
      }
      const need = new Set<string>();
      for (const r of c.solution.decisive) if (r.startsWith('q:')) need.add(r);
      for (const k of c.solution.contradictions) {
        const live = k.pairs.filter((pr) => pr.every((r) => (r.startsWith('q:') ? qs.some((q) => q.id === r.slice(2)) : ev.some((e) => e.id === r.slice(2)))));
        const cheapest = live.sort((a, b) => a.filter((r) => r.startsWith('q:') && !need.has(r)).length - b.filter((r) => r.startsWith('q:') && !need.has(r)).length)[0];
        for (const r of cheapest ?? []) if (r.startsWith('q:')) need.add(r);
      }
      if (need.size > c.questionBudget) p.push(`${label}: needs ${need.size} questions but budget is ${c.questionBudget}`);
      if (qs.length <= c.questionBudget) p.push(`${label}: only ${qs.length} active questions for budget ${c.questionBudget}`);
      for (const ch of c.characters) {
        const n = qs.filter((q) => q.characterId === ch.id).length;
        const set = perCharCounts.get(ch.id) ?? new Set<number>();
        set.add(n); perCharCounts.set(ch.id, set);
      }
    }
    for (const [ch, set] of perCharCounts) if (set.size > 1) p.push(`${s.caseId}: active question count for ${ch} varies across flag combinations (${[...set].join('/')})`);
  }
  return p;
}
