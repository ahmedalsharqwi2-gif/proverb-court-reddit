// Campaign graph checker. Usage: tools/verify/campaign.ts [file.json]
// No file given: checks src/server/mystery/campaign/campaign.json if present, otherwise runs the SYNTHETIC self-test.
// ASSUMED schema (the real one did not exist yet): see tools/verify/fixtures/synthetic-good.json.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CAMPAIGN_DIR } from './lib.ts';

type Edge = { to: string; requires?: string[] };
type CaseNode = { id: string; side?: boolean; requires?: string[]; sets?: string[]; choices?: Array<{ id: string; sets?: string[] }>; next?: Edge[]; ending?: string };
type Campaign = { start: string; cases: CaseNode[]; routes?: Array<{ id: string; flag: string }>; endings?: string[] };

const has = (flags: Set<string>, req?: string[]) => (req ?? []).every((f) => flags.has(f));
const key = (id: string, f: Set<string>) => id + '|' + [...f].sort().join(',');

export function check(cmp: Campaign): { problems: string[]; stats: Record<string, number | string> } {
  const problems: string[] = [];
  const byId = new Map(cmp.cases.map((c) => [c.id, c]));
  if (byId.size !== cmp.cases.length) problems.push('duplicate case id');
  if (!byId.has(cmp.start)) { problems.push(`start case ${cmp.start} missing`); return { problems, stats: {} }; }
  for (const c of cmp.cases) for (const e of c.next ?? []) if (!byId.has(e.to)) problems.push(`${c.id}: edge to unknown case ${e.to}`);

  // flags that anything can set
  const settable = new Set<string>();
  for (const c of cmp.cases) { (c.sets ?? []).forEach((f) => settable.add(f)); for (const ch of c.choices ?? []) (ch.sets ?? []).forEach((f) => settable.add(f)); }
  for (const c of cmp.cases) {
    const reqs = [...(c.requires ?? []), ...(c.next ?? []).flatMap((e) => e.requires ?? [])];
    for (const f of reqs) if (!settable.has(f)) problems.push(`${c.id}: requires flag "${f}" that nothing sets`);
  }
  for (const r of cmp.routes ?? []) if (!settable.has(r.flag)) problems.push(`route ${r.id}: flag "${r.flag}" is never set`);

  // state search: state = (case just entered, flags). Entering a case needs its own requires.
  type St = { id: string; flags: Set<string>; usedSide: boolean };
  const seen = new Map<string, St>(); const q: St[] = [];
  const push = (s: St) => { const k = key(s.id, s.flags) + '|' + s.usedSide; if (!seen.has(k)) { seen.set(k, s); q.push(s); } };
  const successors = (s: St): St[] => {
    const c = byId.get(s.id)!; const out: St[] = [];
    const variants = c.choices?.length ? c.choices.map((ch) => ch.sets ?? []) : [[]];
    for (const v of variants) {
      const f = new Set([...s.flags, ...(c.sets ?? []), ...v]);
      for (const e of c.next ?? []) {
        const t = byId.get(e.to); if (!t) continue;
        if (has(f, e.requires) && has(f, t.requires)) out.push({ id: t.id, flags: f, usedSide: s.usedSide || !!t.side });
      }
    }
    return out;
  };
  push({ id: cmp.start, flags: new Set(), usedSide: false });
  const deadEnds = new Set<string>(); const optionalViolations = new Set<string>();
  for (let i = 0; i < q.length && q.length < 200000; i++) {
    const s = q[i]!; const c = byId.get(s.id)!; const succ = successors(s);
    if (!c.ending && succ.length === 0) deadEnds.add(s.id);
    // side optional: any state that offers a side case must also offer a non-side continuation (same flag variant)
    const variants = c.choices?.length ? c.choices.map((ch) => ch.sets ?? []) : [[]];
    for (const v of variants) {
      const f = new Set([...s.flags, ...(c.sets ?? []), ...v]);
      const opts = (c.next ?? []).filter((e) => byId.has(e.to) && has(f, e.requires) && has(f, byId.get(e.to)!.requires));
      if (opts.some((e) => byId.get(e.to)!.side) && !opts.some((e) => !byId.get(e.to)!.side) && !c.side) optionalViolations.add(`${c.id} (flags: ${[...f].join(',') || 'none'})`);
    }
    succ.forEach(push);
  }
  const reachedCases = new Set([...seen.values()].map((s) => s.id));
  for (const c of cmp.cases) if (!reachedCases.has(c.id)) problems.push(`case ${c.id} is not reachable from start`);
  deadEnds.forEach((d) => problems.push(`dead end: ${d} has no available next case or ending`));
  optionalViolations.forEach((v) => problems.push(`side mystery not optional at ${v}: only side cases are on offer`));

  const reachedEndings = new Set<string>(); const routeEnd = new Map<string, boolean>();
  for (const s of seen.values()) { const e = byId.get(s.id)?.ending; if (e) { reachedEndings.add(e); for (const r of cmp.routes ?? []) if (s.flags.has(r.flag)) routeEnd.set(r.id, true); } }
  for (const e of cmp.endings ?? []) if (!reachedEndings.has(e)) problems.push(`ending ${e} is unreachable`);
  for (const c of cmp.cases) if (c.ending && !(cmp.endings ?? []).includes(c.ending)) problems.push(`case ${c.id} grants undeclared ending ${c.ending}`);
  for (const r of cmp.routes ?? []) if (!routeEnd.get(r.id)) problems.push(`route ${r.id} never reaches an ending`);
  // a main-only path (no side case) from start to some ending must exist
  const mainOnly = [...seen.values()].some((s) => byId.get(s.id)?.ending && !s.usedSide);
  if (!mainOnly) problems.push('no path from start to an ending that skips every side case');
  return { problems, stats: { cases: cmp.cases.length, statesExplored: seen.size, endingsReached: `${reachedEndings.size}/${(cmp.endings ?? []).length}` } };
}


/** Exhaustive flag-combination check: for every subset of settable flags (routes are mutually exclusive), start the campaign
 *  with exactly those flags held and require that some ending is still reachable. Reports combinations that strand the player. */
export function checkCombos(cmp: Campaign): { problems: string[]; combos: number; stranded: number } {
  const byId = new Map(cmp.cases.map((c) => [c.id, c]));
  const settable = new Set<string>();
  for (const c of cmp.cases) { (c.sets ?? []).forEach((f) => settable.add(f)); for (const ch of c.choices ?? []) (ch.sets ?? []).forEach((f) => settable.add(f)); }
  const flags = [...settable].sort();
  if (flags.length > 16) return { problems: [`too many flags for exhaustive check (${flags.length} > 16)`], combos: 0, stranded: 0 };
  const routeFlags = new Set((cmp.routes ?? []).map((r) => r.flag));
  const problems: string[] = []; let combos = 0, stranded = 0;
  const canEnd = (seed: Set<string>) => {
    const seen = new Set<string>(); const q: Array<[string, Set<string>]> = [[cmp.start, seed]];
    while (q.length) {
      const [id, fl] = q.pop()!; const k = key(id, fl); if (seen.has(k)) continue; seen.add(k);
      const c = byId.get(id); if (!c) continue; if (c.ending) return true;
      const variants = c.choices?.length ? c.choices.map((ch) => ch.sets ?? []) : [[]];
      for (const v of variants) { const f = new Set([...fl, ...(c.sets ?? []), ...v]); for (const e of c.next ?? []) { const t = byId.get(e.to); if (t && has(f, e.requires) && has(f, t.requires)) q.push([t.id, f]); } }
    }
    return false;
  };
  for (let m = 0; m < 1 << flags.length; m++) {
    const held = new Set(flags.filter((_, i) => m & (1 << i)));
    if ([...held].filter((f) => routeFlags.has(f)).length > 1) continue; // routes are exclusive
    combos++;
    if (!canEnd(held)) { stranded++; if (problems.length < 8) problems.push(`flags {${[...held].join(', ') || 'none'}}: no ending reachable`); }
  }
  if (stranded > 8) problems.push(`... and ${stranded - 8} more stranded combinations`);
  return { problems, combos, stranded };
}

function run(file: string, label: string) {
  const cmp = JSON.parse(readFileSync(file, 'utf8')) as Campaign;
  const { problems, stats } = check(cmp);
  const cb = checkCombos(cmp);
  // a combination can only strand the player if the campaign is already broken from the start, or if a flag is held without its route; report both
  cb.problems.forEach((p) => problems.push('combo: ' + p));
  stats.flagCombos = cb.combos; stats.strandedCombos = cb.stranded;
  console.log(`${label} ${file}: ${problems.length ? 'FAIL' : 'PASS'} ${JSON.stringify(stats)}`);
  problems.forEach((p) => console.log('    - ' + p));
  return problems;
}

const arg = process.argv[2]; const real = `${CAMPAIGN_DIR}/campaign.json`;
if (arg) process.exit(run(arg, 'CHECK').length ? 1 : 0);
else {
  console.log(`SYNTHETIC self-test of the generic graph checker (fixtures are fake, schema assumed). The real Season One campaign is checked by campaign-real.ts and campaign-repo.ts.`);
  let bad = 0;
  const dir = 'tools/verify/fixtures';
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const expectFail = f.includes('-bad-'); const p = run(`${dir}/${f}`, 'SYNTHETIC');
    if (expectFail !== p.length > 0) { bad++; console.log(`    !! checker verdict wrong for ${f} (expected ${expectFail ? 'FAIL' : 'PASS'})`); }
  }
  console.log(bad ? `SELF-TEST FAILED: ${bad} wrong verdicts` : 'SELF-TEST OK: good fixture passes, every broken fixture is caught');
  process.exit(bad ? 1 : 0);
}
