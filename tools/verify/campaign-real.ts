// Real campaign check for Season One ("old-city"). Usage: campaign-real.ts [dir]   (default tools/verify/data/campaign-old-city)
// Enumerates every seal x choice combination, resolves the finale ending, and plays cases 7/8 per flag combination with the `when` filter.
import { readFileSync, existsSync } from 'node:fs';
import { ask, deliver, inspect, newSession, validateCase } from '../../src/server/mystery/engine.ts';
import type { MysteryCase } from '../../src/server/mystery/engine.ts';

const dir = process.argv[2] ?? 'tools/verify/data/campaign-old-city';
const cmp = JSON.parse(readFileSync(`${dir}/campaign.json`, 'utf8'));
const fails: string[] = []; const notes: string[] = [];
const F = (m: string) => fails.push(m);
let checks = 0; const T = (ok: boolean, m: string) => { checks++; if (!ok) F(m); };

// ---- A. structure
type Step = { n: number; caseId: string; requires: string[]; sets: string[]; seal: string; choice?: string; page: { number: number; title: string }; usesFlags?: string[] };
const order: Step[] = cmp.order;
const cases = new Map<string, any>();
for (const s of order) { const p = `${dir}/cases/${s.caseId}.json`; if (!existsSync(p)) { F(`case file missing: ${p}`); continue; } cases.set(s.caseId, JSON.parse(readFileSync(p, 'utf8'))); }
const choiceFlags = new Set<string>(cmp.choices.flatMap((c: any) => c.options.map((o: any) => o.setsFlag)));
const gateFlag: string = cmp.palaceGate.flag;
const granted = new Set<string>(); // flags the story can have set before a given case (walk in order)
const settable = new Set<string>([gateFlag, ...choiceFlags, ...order.flatMap((s) => [...s.sets, s.seal])]);
for (const s of order) {
  for (const r of s.requires) T(granted.has(r) || r === gateFlag, `case ${s.n} ${s.caseId}: requires "${r}" that no earlier case sets`);
  s.sets.forEach((f) => granted.add(f));
  const c = cases.get(s.caseId); if (!c) continue;
  const cb = c.campaign ?? {};
  T(JSON.stringify(cb.requires ?? []) === JSON.stringify(s.requires), `${s.caseId}: campaign.requires differs from campaign.json`);
  T(JSON.stringify(cb.sets ?? []) === JSON.stringify(s.sets), `${s.caseId}: campaign.sets differs from campaign.json`);
  T(cb.page?.number === s.page.number && cb.page?.title === s.page.title, `${s.caseId}: page differs`);
  for (const f of s.usesFlags ?? []) T(choiceFlags.has(f), `${s.caseId}: usesFlags "${f}" is not set by any choice`);
  // seal card exists, is optional and not gated
  const seal = (c.evidence ?? []).find((e: any) => e.setsFlag === s.seal);
  T(!!seal && seal.optional === true && !seal.when, `${s.caseId}: seal card for ${s.seal} missing, not optional, or gated`);
}
T(new Set(order.map((s) => s.caseId)).size === order.length, 'duplicate caseId in order');
for (const ch of cmp.choices) {
  const after = order.find((s) => s.caseId === ch.after); T(!!after, `choice ${ch.id}: after-case ${ch.after} not in order`);
  T(ch.exactlyOne === true && ch.options.length === 2, `choice ${ch.id}: expected exactly-one with 2 options`);
  const c = cases.get(ch.after); const cc = c?.campaign?.choice;
  T(!!cc && cc.id === ch.id && JSON.stringify(cc.options.map((o: any) => o.setsFlag)) === JSON.stringify(ch.options.map((o: any) => o.setsFlag)), `choice ${ch.id}: case file choice block differs from campaign.json`);
}
// every flag required anywhere is settable
for (const s of order) for (const r of s.requires) T(settable.has(r), `required flag "${r}" is never set`);
for (const e of cmp.endings) for (const f of e.requires.flags) T(settable.has(f), `ending ${e.key}: flag "${f}" never set`);

// ---- B. enumeration: 7 seals x page choice x key choice x bonus seal 8
const pageFlags = cmp.choices[0].options.map((o: any) => o.setsFlag), keyFlags = cmp.choices[1].options.map((o: any) => o.setsFlag);
const matches = (e: any, verdict: string, flags: Set<string>) => e.requires.verdict === verdict && e.requires.flags.every((f: string) => flags.has(f));
const pop = (m: number) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
let combos = 0, open = 0, locked = 0, oneEnding = 0; const perEnding: Record<string, number> = {}; const gateDiff: string[] = [];
const finaleVerdict = cases.get('mystery-s1-08')?.solution?.verdictId;
T(finaleVerdict === 'thorne', `finale case solution verdict is "${finaleVerdict}", endings expect "thorne"`);
for (let seals = 0; seals < 128; seals++) for (const pg of pageFlags) for (const ky of keyFlags) for (const bonus of [0, 1]) {
  combos++;
  const flags = new Set<string>([pg, ky]); if (bonus) flags.add('seal_8');
  for (let i = 0; i < 7; i++) if (seals & (1 << i)) flags.add(`seal_${i + 1}`);
  const gateOpen = pop(seals) >= 4; // rule: at least 4 of seal_1..seal_7 when case 7 is solved (seal_7 counted: it is picked up in case 7 itself)
  if (gateOpen) { flags.add(gateFlag); open++; const hit = cmp.endings.filter((e: any) => matches(e, finaleVerdict, flags)); if (hit.length === 1) { oneEnding++; perEnding[hit[0].key] = (perEnding[hit[0].key] ?? 0) + 1; } else F(`open gate, flags {${[...flags].join(',')}}: ${hit.length} endings match`); }
  else { locked++; }
  // the ambiguous reading: seal_7 not counted at the moment case 7 is solved
  if (gateOpen && pop(seals & 63) < 4) gateDiff.push('x');
  // wrong finale verdicts never produce an ending
  for (const wv of cases.get('mystery-s1-08')?.verdicts?.map((v: any) => v.id).filter((v: string) => v !== finaleVerdict) ?? []) if (cmp.endings.some((e: any) => matches(e, wv, flags))) F(`wrong verdict ${wv} would match an ending`);
}
const gateAmbiguous = new Set(gateDiff).size ? gateDiff.length / 4 : 0; // /4 collapses the page/key combos... counted per (seals,bonus) below
// ---- C. play every case per when-combination
const play = (c: MysteryCase, label: string, flags: string[]) => {
  const act = <T extends { when?: string[] | null }>(l: T[]) => l.filter((x) => !x.when || x.when.every((f) => flags.includes(f)));
  const v: any = { ...c, evidence: act((c as any).evidence), questions: act((c as any).questions) };
  const probs = validateCase(v); if (probs.length) { F(`${label}: validateCase ${probs.join('; ')}`); return; }
  const per: Record<string, number> = {}; for (const q of v.questions) per[q.characterId] = (per[q.characterId] ?? 0) + 1;
  const perStr = JSON.stringify(per);
  const refs = new Set<string>(v.solution.decisive); const pairs: Array<[string, string]> = [];
  for (const k of v.solution.contradictions) { const p = [...k.pairs].sort((a: any, b: any) => a.filter((r: string) => r.startsWith('q:') && !refs.has(r)).length - b.filter((r: string) => r.startsWith('q:') && !refs.has(r)).length)[0]; if (p) { pairs.push(p); p.forEach((r: string) => refs.add(r)); } }
  let s = newSession(v);
  for (const r of refs) { const st = r.startsWith('q:') ? ask(v, s, r.slice(2)) : inspect(v, s, r.slice(2)); if (!st.ok) { F(`${label}: cannot discover ${r}: ${st.message}`); return; } s = st.session; }
  const d = deliver(v, s, { verdictId: v.solution.verdictId, reasonId: v.solution.reasonId, support: v.solution.decisive.slice(0, v.maxSupport), contradictions: pairs.slice(0, v.maxContradictions) });
  if (!d.ok) F(`${label}: delivery rejected ${d.message}`); else if (d.reveal.breakdown.total < 85) F(`${label}: decisive path scored ${d.reveal.breakdown.total}`); else checks++;
  // decisive refs must be unconditional
  for (const r of c.solution.decisive) { const id = r.slice(2); const it = [...((c as any).evidence), ...((c as any).questions)].find((x: any) => x.id === id); if (it?.when) F(`${label}: decisive ${r} is conditional`); }
  return perStr;
};
const combosSeen: Record<string, string[]> = {};
for (const [id, c] of cases) {
  const uses = order.find((s) => s.caseId === id)?.usesFlags;
  const lists = uses ? pageFlags.flatMap((p: string) => keyFlags.map((k: string) => [p, k])) : [[]];
  for (const fl of lists) { const r = play(c, `${id} [${fl.join(' + ') || 'no flags'}]`, fl); if (r && uses) (combosSeen[id] ??= []).push(r); }
}
for (const [id, arr] of Object.entries(combosSeen)) T(arr.length === 4, `${id}: ${arr.length}/4 flag combinations playable`);

// ---- engine support (does the engine implement the campaign?)
const engineSrc = readFileSync('src/server/mystery/engine.ts', 'utf8') + readFileSync('src/server/routes/mystery.ts', 'utf8');
const missing = ['setsFlag', 'when', 'optional', 'palace', 'campaign', 'seal'].filter((k) => !new RegExp(k).test(engineSrc));

console.log(`CAMPAIGN (real: ${cmp.id}, ${order.length} cases, ${cmp.endings.length} endings) from ${dir}`);
console.log(`FAILURES (${fails.length}):`); fails.slice(0, 40).forEach((f) => console.log('  FAIL ' + f)); if (fails.length > 40) console.log(`  ... ${fails.length - 40} more`);
console.log(`checks run: ${checks}`);
console.log(`combinations enumerated: ${combos} (128 seal subsets of seal_1..7 x 2 page x 2 key x 2 bonus seal_8)`);
console.log(`  palace gate open (>=4 seals): ${open}, locked: ${locked} (finale locked; player must replay earlier cases to find marks)`);
console.log(`  open combinations resolving to exactly one ending: ${oneEnding}/${open}; per ending: ${JSON.stringify(perEnding)}`);
console.log(`  gate-rule ambiguity: if seal_7 does NOT count at the moment case 7 is solved, ${new Set(gateDiff).size ? 'the gate result changes for ' + gateDiff.length + ' of ' + combos + ' combinations (those with exactly 4 seals including seal_7)' : 'no combination changes'}`);
console.log(`engine words not found in src/server/mystery/engine.ts or routes/mystery.ts: ${JSON.stringify(missing)} => the engine does not implement flags, when-filters, optional seal cards, the palace gate or ending lookup yet`);
process.exit(fails.length ? 1 : 0);
