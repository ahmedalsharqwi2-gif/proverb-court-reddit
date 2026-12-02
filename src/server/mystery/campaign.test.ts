import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChoice, CAMPAIGN, CAMPAIGN_CASES, campaignView, emptyCampaign, endingFor, flagSet,
  masteryFor, maybeOpenPalace, openNote, recordSeal, recordSolved, validateCampaign,
} from './campaign.ts';
import { bookViewFor, validateBook } from './book.ts';
import { ask, deliver, inspect, newSession, solveCipher, solveFragmentPuzzle, toPublic } from './engine.ts';
import type { MysteryCase } from './engine.ts';
import { MYSTERIES } from './registry.ts';
import type { CampaignProgress } from '../../shared/campaign-types.ts';
import type { MysterySession } from '../../shared/mystery-types.ts';

const AT = '2026-12-02T00:00:00.000Z';

test('the real Season One campaign validates clean', () => {
  const problems = validateCampaign();
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('book content consistency: no structural problems; open items are warnings', () => {
  const { problems, warnings } = validateBook();
  assert.deepEqual(problems, [], problems.join('\n'));
  assert.ok(warnings.some((x) => x.includes("reviewStatus is 'draft'")), 'draft flag expected until the source re-fetch pass');
  for (const w of warnings) assert.ok(w.includes('reviewStatus') || w.includes('renders the translation differently') || w.includes('non-https'), `unexpected warning: ${w}`);
});

test('campaign cases are in no ranked, daily, survival, duel or personal pool', () => {
  const pool = new Set(MYSTERIES.map((m) => m.id));
  for (const id of Object.keys(CAMPAIGN_CASES)) assert.ok(!pool.has(id), `${id} must not be in MYSTERIES`);
  assert.equal(MYSTERIES.some((m) => Boolean(m.campaign)), false, 'no campaign case in the rotation');
});

/** Optimal play: inspect all evidence (free), ask only the questions the cheapest solution path needs. */
export function optimalScore(c: MysteryCase): number {
  let s: MysterySession = newSession(c);
  for (const e of c.evidence) {
    if (e.unlockedBy) continue; // puzzle findings unlock by solving the puzzle
    const r = inspect(c, s, e.id);
    assert.ok(r.ok, `inspect ${e.id}`);
    s = r.session;
  }
  const need = new Set<string>();
  for (const r of c.solution.decisive) if (r.startsWith('q:')) need.add(r.slice(2));
  const pairs: Array<[string, string]> = [];
  for (const k of c.solution.contradictions) {
    const cheapest = [...k.pairs].sort((a, b) => a.filter((r) => r.startsWith('q:') && !need.has(r.slice(2))).length - b.filter((r) => r.startsWith('q:') && !need.has(r.slice(2))).length)[0]!;
    for (const r of cheapest) if (r.startsWith('q:')) need.add(r.slice(2));
    pairs.push(cheapest as [string, string]);
  }
  for (const q of need) {
    const r = ask(c, s, q);
    assert.ok(r.ok, `ask ${q}`);
    s = r.session;
  }
  const out = deliver(c, s, {
    verdictId: c.solution.verdictId, reasonId: c.solution.reasonId,
    support: c.solution.decisive, contradictions: pairs,
  });
  assert.ok(out.ok);
  return out.reveal.breakdown.total;
}

test('122 and 117 keep a perfect optimal score with the Seal Mark card added', () => {
  assert.equal(optimalScore(CAMPAIGN_CASES['mystery-122']!), 100);
  assert.equal(optimalScore(CAMPAIGN_CASES['mystery-117']!), 100);
});

test('optional Seal Mark cards are inspectable but never count as support', () => {
  const c = CAMPAIGN_CASES['mystery-122']!;
  assert.equal(c.evidence.find((e) => e.id === 'seal1')?.optional, true);
  const r = inspect(c, newSession(c), 'seal1');
  assert.ok(r.ok);
  // citing the card as support is scored as wrong support, so optimal play leaves it out
  assert.ok(!c.solution.decisive.includes('e:seal1'));
});

test('campaign walkthrough: gating, choices, seals, palace gate, ending', () => {
  let p: CampaignProgress = emptyCampaign();
  let view = campaignView(p);
  assert.equal(view.steps[0]!.state, 'available');
  assert.equal(view.steps[1]!.state, 'locked');
  assert.equal(view.steps[3]!.state, 'locked');

  p = recordSolved(p, 'mystery-122', true, AT)!;
  view = campaignView(p);
  assert.equal(view.steps[1]!.state, 'available', 'Harbor opens after the Bazaar');
  assert.equal(view.steps[2]!.state, 'available', 'Library opens after the Bazaar');
  assert.equal(view.steps[3]!.state, 'locked', 'Inn needs both Harbor and Library');

  assert.equal(recordSolved(p, 'mystery-122', true, AT), null, 'a solved case does not record twice');
  p = recordSolved(p, 'mystery-s1-02', false, AT)!;
  p = recordSolved(p, 'mystery-s1-03', true, AT)!;
  view = campaignView(p);
  assert.equal(view.steps[2]!.choicePending, 'page_disposition');

  assert.equal(applyChoice(p, 'page_disposition', 'key_shared'), null, 'wrong choice flag rejected');
  assert.equal(applyChoice(p, 'key_disposition', 'key_shared'), null, 'choice before its case is rejected');
  p = applyChoice(p, 'page_disposition', 'page_filed')!;
  assert.equal(applyChoice(p, 'page_disposition', 'page_held'), null, 'a choice cannot be changed');
  assert.equal(p.flags['page_filed'], true);

  p = recordSolved(p, 'mystery-s1-04', true, AT)!;
  p = recordSolved(p, 'mystery-s1-05', true, AT)!;
  p = applyChoice(p, 'key_disposition', 'key_shared')!;
  p = recordSolved(p, 'mystery-117', true, AT)!;
  view = campaignView(p);
  assert.equal(view.steps[7]!.state, 'locked', 'the finale needs palace_open');

  p = recordSolved(p, 'mystery-s1-07', true, AT)!;
  assert.equal(p.flags['palace_open'] ?? false, false, 'no seals found: the palace stays shut');
  assert.equal(campaignView(p).steps[7]!.state, 'locked');

  for (const [cid, ev] of [['mystery-122', 'seal1'], ['mystery-s1-02', 'seal2'], ['mystery-s1-03', 'seal3'], ['mystery-s1-04', 'seal4']] as const) {
    p = recordSeal(p, cid, ev)!;
  }
  p = maybeOpenPalace(p);
  assert.equal(p.flags['palace_open'], true, 'four Seal Marks open the palace');
  assert.equal(recordSeal(p, 'mystery-122', 'weights'), null, 'a non-optional card sets no flag');

  p = recordSolved(p, 'mystery-s1-08', true, AT)!;
  view = campaignView(p);
  assert.equal(view.steps[7]!.state, 'done');
  assert.equal(view.ending?.key, 'E1', 'page_filed + key_shared + Thorne verdict -> The Open Ledger');
});

test('wrong finale verdict: no ending, only the wrong-verdict line', () => {
  // Delivering against the wrong person must never produce an ending card, whatever the flags.
  let p: CampaignProgress = emptyCampaign();
  for (const s of CAMPAIGN.order) p = recordSolved(p, s.caseId, true, AT)!;
  p = { ...p, solved: { ...p.solved, 'mystery-s1-08': { correct: false, correctReason: false, at: AT } } };
  p = applyChoice(p, 'choice-page', 'page_filed') ?? p;
  p = applyChoice(p, 'choice-key', 'key_shared') ?? p;
  const view = campaignView(p);
  assert.equal(view.ending, null, 'no ending on a wrong finale verdict');
  assert.ok(CAMPAIGN.wrongVerdict.length > 10, 'a wrong-verdict line exists');
});

test('the finale verdict against Thorne rests on evidence refs only, never proverbs or story ids', () => {
  const f = CAMPAIGN_CASES['mystery-s1-08']!;
  const evIds = new Set(f.evidence.map((e) => e.id));
  const qIds = new Set(f.questions.map((q) => q.id));
  assert.ok(f.solution.decisive.length > 0, 'the finale names decisive evidence');
  for (const r of f.solution.decisive) {
    if (r.startsWith('e:')) assert.ok(evIds.has(r.slice(2)), `decisive ref ${r} resolves to a real evidence card`);
    else if (r.startsWith('q:')) assert.ok(qIds.has(r.slice(2)), `decisive ref ${r} resolves to real testimony`);
    else assert.fail(`decisive ref ${r} is neither evidence nor testimony`);
  }
  for (const contra of f.solution.contradictions) {
    for (const r of contra.pairs.flat()) assert.ok(r.startsWith('e:') || r.startsWith('q:'), `clash ref ${r} is not evidence/testimony`);
  }
  // The proverb is context, never a solution input.
  assert.ok(!JSON.stringify(f.solution).includes('proverb-'), 'no proverb id anywhere in the solution');
});

test('endingFor matches every choice combination to exactly one ending', () => {
  const v = CAMPAIGN_CASES['mystery-s1-08']!.solution.verdictId;
  assert.equal(endingFor(new Set(['page_filed', 'key_shared']), v)?.key, 'E1');
  assert.equal(endingFor(new Set(['page_filed', 'key_kept']), v)?.key, 'E2');
  assert.equal(endingFor(new Set(['page_held', 'key_shared']), v)?.key, 'E3');
  assert.equal(endingFor(new Set(['page_held', 'key_kept']), v)?.key, 'E4');
  assert.equal(endingFor(new Set(['page_filed']), v), null, 'no ending without both choices');
});

test('mastery: discovered -> understood -> applied through a later wisdom-note case', () => {
  let p: CampaignProgress = emptyCampaign();
  p = recordSolved(p, 'mystery-122', false, AT)!; // correct verdict, wrong reason
  let m = masteryFor(p);
  assert.equal(m.find((x) => x.page === 1)?.state, 'discovered');

  p = emptyCampaign();
  p = recordSolved(p, 'mystery-122', true, AT)!;
  m = masteryFor(p);
  assert.equal(m.find((x) => x.page === 1)?.state, 'understood');
  assert.equal(m.find((x) => x.page === 1)?.state === 'applied', false, 'not applied before the later case');

  // case 4's wisdom note points at page 1
  p = recordSolved(p, 'mystery-s1-02', true, AT)!;
  p = recordSolved(p, 'mystery-s1-03', true, AT)!;
  p = recordSolved(p, 'mystery-s1-04', true, AT)!;
  m = masteryFor(p);
  assert.equal(m.find((x) => x.page === 1)?.state, 'understood', 'the note must be opened first');
  p = openNote(p, 'mystery-s1-04');
  m = masteryFor(p);
  assert.equal(m.find((x) => x.page === 1)?.state, 'applied');
});

test('when-gated content follows the player flags', () => {
  const c = CAMPAIGN_CASES['mystery-s1-07']!;
  const filed = toPublic(c, new Set(['page_filed', 'key_shared']));
  const held = toPublic(c, new Set(['page_held', 'key_kept']));
  assert.ok(filed.evidence.some((e) => e.id === 'certcopy'));
  assert.ok(!filed.evidence.some((e) => e.id === 'custody'));
  assert.ok(held.evidence.some((e) => e.id === 'custody'));
  assert.ok(!held.evidence.some((e) => e.id === 'certcopy'));
  assert.ok(filed.evidence.some((e) => e.id === 'decoded'));
  assert.ok(!filed.evidence.some((e) => e.id === 'coopernote'));

  const s = newSession(c);
  assert.equal(inspect(c, s, 'certcopy').ok, false, 'no flags: the gated card does not exist');
  assert.ok(inspect(c, s, 'certcopy', new Set(['page_filed'])).ok, 'the flag opens the card');
  const q = c.questions.find((x) => x.when?.includes('page_held'))!;
  assert.equal(ask(c, s, q.id).ok, false);
  assert.ok(ask(c, s, q.id, new Set(['page_held'])).ok);
  // decisive refs are active under every combination
  for (const combo of [['page_filed', 'key_shared'], ['page_filed', 'key_kept'], ['page_held', 'key_shared'], ['page_held', 'key_kept']]) {
    const pub = toPublic(c, new Set(combo));
    for (const r of c.solution.decisive) {
      const id = r.slice(2);
      assert.ok(r.startsWith('q:') ? pub.questions.some((x) => x.id === id) : pub.evidence.some((x) => x.id === id), `${r} active under ${combo}`);
    }
  }
});

test('fragment puzzle and cipher are checked server-side', () => {
  const c3 = CAMPAIGN_CASES['mystery-s1-03']!;
  let s = newSession(c3);
  assert.equal(solveFragmentPuzzle(c3, s, ['f1', 'f3', 'f2']).ok, false, 'wrong order rejected');
  let r = solveFragmentPuzzle(c3, s, ['f1', 'f2', 'f3']);
  assert.ok(r.ok);
  assert.match(r.reveal, /sluice and quay tolls/);
  s = r.session;
  assert.ok(s.puzzles?.['fp-old-sheet']);
  assert.ok(solveFragmentPuzzle(c3, s, ['f3', 'f2', 'f1']).ok, 're-solving is free and idempotent');

  const c5 = CAMPAIGN_CASES['mystery-s1-05']!;
  let s5 = newSession(c5);
  assert.equal(solveCipher(c5, s5, 'EIGHT BARRELS UNPAID').ok, false, 'the cipher needs its evidence first');
  s5 = inspect(c5, s5, 'key').session;
  assert.equal(solveCipher(c5, s5, 'eight  barrels   unpaid').ok ?? true, true);
  const bad = solveCipher(c5, s5, 'NINE BARRELS PAID');
  assert.equal(bad.ok, false);
  const good = solveCipher(c5, s5, 'eight barrels unpaid');
  assert.ok(good.ok, 'case-insensitive, whitespace-tolerant');
  assert.match(good.reveal, /EIGHT BARRELS UNPAID/);
});

test('Book payload: missing pages carry no text; recovered pages carry full sourced content', () => {
  let p: CampaignProgress = emptyCampaign();
  let view = bookViewFor(p);
  assert.equal(view.progress.total, 8);
  assert.equal(view.progress.recovered, 0);
  const flat = view.chapters.flatMap((c) => c.pages);
  assert.equal(flat.length, 8);
  for (const page of flat) {
    assert.equal(page.status, 'missing');
    assert.equal(page.title, '');
    assert.equal(page.caseId, '');
    assert.equal(page.theme, '');
    assert.equal(page.original, undefined, 'no wording on a missing page');
    assert.equal(page.sources, undefined);
  }
  p = recordSolved(p, 'mystery-122', true, AT)!;
  view = bookViewFor(p);
  const p1 = view.chapters.flatMap((c) => c.pages).find((x) => x.id === 'page-1')!;
  assert.equal(p1.status, 'recovered');
  assert.equal(p1.title, 'The Page of the Market Cry');
  assert.equal(p1.original, 'ei auta itku markkinoilla');
  assert.equal(p1.language, 'Finnish');
  assert.ok((p1.sources ?? []).length >= 2);
  assert.ok(p1.sources!.every((s) => s.url.startsWith('https://')));
  assert.equal(p1.recoveredAt, AT);
  assert.equal(p1.mastery, 'understood');
  assert.equal(view.progress.recovered, 1);
  assert.ok(view.themes.includes('responsibility'));
});

test('every flag combination of cases 7 and 8 keeps exactly the same per-character question counts', () => {
  // covered by validateCampaign's per-combo check; this asserts the property directly
  for (const id of ['mystery-s1-07', 'mystery-s1-08']) {
    const c = CAMPAIGN_CASES[id]!;
    const combos = [['page_filed', 'key_shared'], ['page_filed', 'key_kept'], ['page_held', 'key_shared'], ['page_held', 'key_kept']];
    const counts = combos.map((combo) => {
      const pub = toPublic(c, new Set(combo));
      return c.characters.map((ch) => pub.questions.filter((q) => q.characterId === ch.id).length).join(',');
    });
    assert.ok(new Set(counts).size === 1, `${id}: per-character counts differ across combos: ${counts.join(' vs ')}`);
  }
});

test('flagSet only counts true flags', () => {
  const p: CampaignProgress = { ...emptyCampaign(), flags: { a: true, b: false } };
  assert.ok(flagSet(p).has('a'));
  assert.ok(!flagSet(p).has('b'));
});
