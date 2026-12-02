// In-repo campaign check: runs the repo's own validators and drives the real campaign functions (not the JSON) through every seal x choice combination.
import { readFileSync, readdirSync } from 'node:fs';
import { CAMPAIGN, CAMPAIGN_CASES, applyChoice, campaignView, emptyCampaign, endingFor, flagSet, maybeOpenPalace, recordSeal, recordSolved, validateCampaign } from '../../src/server/mystery/campaign.ts';
import { validateBook } from '../../src/server/mystery/book.ts';
import type { CampaignProgress } from '../../src/server/mystery/campaign.ts';

const fails: string[] = []; const notes: string[] = []; let checks = 0;
const T = (ok: boolean, m: string) => { checks++; if (!ok) fails.push(m); };
const vc = validateCampaign(); vc.forEach((p) => fails.push('validateCampaign: ' + p));
const vb = validateBook(); vb.problems.forEach((p) => fails.push('validateBook: ' + p));
const gate = CAMPAIGN.palaceGate.flag;
const steps = CAMPAIGN.order; const pageCh = CAMPAIGN.choices[0]!, keyCh = CAMPAIGN.choices[1]!;
const sealCard = (caseId: string) => CAMPAIGN_CASES[caseId]!.evidence.find((e) => e.optional && e.setsFlag === steps.find((s) => s.caseId === caseId)!.seal)!.id;
const AT = '2026-12-02T00:00:00Z';
let combos = 0, open = 0, locked = 0, oneEnding = 0, noEnding = 0, replayStuck = 0, replayOpenedByFn = 0; const per: Record<string, number> = {};
for (let seals = 0; seals < 128; seals++) for (const pg of pageCh.options) for (const ky of keyCh.options) {
  combos++;
  let p: CampaignProgress = emptyCampaign();
  for (let i = 0; i < 7; i++) {
    const s = steps[i]!;
    if (seals & (1 << i)) { const r = recordSeal(p, s.caseId, sealCard(s.caseId)); T(!!r, `seal card ${s.caseId} rejected`); if (r) p = r; }
    const r = recordSolved(p, s.caseId, true, AT); T(!!r, `solve ${s.caseId} rejected`); if (r) p = r;
    if (s.choice) { const o = s.choice === pageCh.id ? pg : ky; const c = applyChoice(p, s.choice, o.setsFlag); T(!!c, `choice ${s.choice} rejected`); if (c) p = c; }
  }
  const pop = [...Array(7).keys()].filter((i) => seals & (1 << i)).length;
  const isOpen = !!p.flags[gate];
  T(isOpen === pop >= 4, `seals ${seals.toString(2).padStart(7, '0')}: palace ${isOpen ? 'open' : 'locked'} with ${pop} seals`);
  if (isOpen) {
    open++;
    const r = recordSolved(p, steps[7]!.caseId, true, AT)!; const f = flagSet(r);
    const e = endingFor(f, CAMPAIGN_CASES[steps[7]!.caseId]!.solution.verdictId);
    const v = campaignView(r).ending;
    if (e && v && e.key === v.key) { oneEnding++; per[e.key] = (per[e.key] ?? 0) + 1; } else F(`open, ${pg.setsFlag}+${ky.setsFlag}: ending lookup ${e?.key}/${v?.key}`);
    for (const wv of CAMPAIGN_CASES[steps[7]!.caseId]!.verdicts.map((x) => x.id).filter((x) => x !== CAMPAIGN_CASES[steps[7]!.caseId]!.solution.verdictId)) if (endingFor(f, wv)) F(`wrong verdict ${wv} yields an ending`);
  } else {
    locked++;
    // case 8 must be listed locked
    const view = campaignView(p).steps.find((s) => s.caseId === steps[7]!.caseId)!;
    T(view.state === 'locked', `locked palace but case 8 state is ${view.state}`);
    // replay: the player finds the missing marks by replaying earlier cases
    let q = p; for (let i = 0; i < 7; i++) if (!(seals & (1 << i))) q = recordSeal(q, steps[i]!.caseId, sealCard(steps[i]!.caseId)) ?? q;
    if (!q.flags[gate]) replayStuck++; // flag is not set by recordSeal alone
    if (maybeOpenPalace(q).flags[gate]) replayOpenedByFn++;
    // would another recordSolved on a solved case re-evaluate? it returns null, so no.
    if (recordSolved(q, steps[6]!.caseId, true, AT) !== null) F('replay of a solved case unexpectedly re-recorded');
  }
}
function F(m: string) { fails.push(m); }
// wiring: do any server routes call the campaign functions?
const routes = readdirSync('src/server/routes').filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`src/server/routes/${f}`, 'utf8')).join('\n');
const wired = ['recordSolved', 'recordSeal', 'applyChoice', 'maybeOpenPalace', 'campaignView', 'masteryFor', 'bookViewFor'].filter((n) => routes.includes(n));
console.log(`CAMPAIGN IN-REPO (${CAMPAIGN.id}, ${steps.length} cases, ${CAMPAIGN.endings.length} endings)`);
console.log(`FAILURES (${fails.length}):`); fails.slice(0, 30).forEach((f) => console.log('  FAIL ' + f));
console.log(`validateCampaign problems: ${vc.length}; validateBook problems: ${vb.problems.length}, warnings: ${vb.warnings.length}`); vb.warnings.slice(0, 10).forEach((w) => console.log('  warn ' + w));
console.log(`checks run: ${checks}; combinations driven through the real functions: ${combos} (128 seal subsets of seal_1..7 x page x key)`);
console.log(`  palace open: ${open}, locked: ${locked}; open combos resolving to one ending: ${oneEnding}/${open} ${JSON.stringify(per)}`);
console.log(`  locked combos after replaying to collect the missing marks: palace flag still unset after recordSeal alone in ${replayStuck}/${locked}; maybeOpenPalace would open it in ${replayOpenedByFn}/${locked} (it must be called after a replayed seal)`);
console.log(`  server routes calling campaign functions: ${wired.length ? JSON.stringify(wired) : 'NONE'}`);
process.exit(fails.length ? 1 : 0);
