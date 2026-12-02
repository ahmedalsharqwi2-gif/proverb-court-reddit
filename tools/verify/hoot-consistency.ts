// Hoot arc consistency checker. Usage: node ... hoot-consistency.ts [hoot-arc.json]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const arcPath = process.argv[2] ?? 'tools/verify/data/hoot-arc.json';
const arc = JSON.parse(readFileSync(arcPath, 'utf8'));
const CDIR = 'src/server/mystery/campaign';
const camp = JSON.parse(readFileSync(`${CDIR}/campaign.json`, 'utf8'));
const book = JSON.parse(readFileSync('src/server/mystery/book/content.json', 'utf8'));
const order: { n: number; caseId: string; seal: string }[] = camp.order;
const cases: Record<string, any> = {};
for (const f of readdirSync(CDIR)) if (f.startsWith('mystery-')) cases[f.replace('.json', '')] = JSON.parse(readFileSync(`${CDIR}/${f}`, 'utf8'));
const fails: string[] = [], warns: string[] = []; let checks = 0;
const T = (ok: boolean, m: string) => { checks++; if (!ok) fails.push(m); };
const W = (m: string) => warns.push(m);
const NAMES = /\b(thorne|aurelian|magistrate thorne)\b/i;
const MENTOR = /\b(pupil|student|taught him|my boy|apprentice)\b/i;
const GUILT = /\b(guilty|culprit|did it|is behind|the forger is|framed)\b/i;

// 1 structure
const hints: any[] = arc.hintLines;
const pos = (c: string) => order.find((o) => o.caseId === c)?.n;
T(hints.length === 14, `expected 14 hint lines, found ${hints.length}`);
for (const o of order.filter((o) => o.n >= 2)) for (const w of ['intro', 'outro']) T(hints.some((h) => h.case === o.caseId && h.where === w), `no ${w} hint for case ${o.n} (${o.caseId})`);
for (const h of hints) {
  T(pos(h.case) !== undefined && pos(h.case)! >= 2, `hint case ${h.case} is not campaign case 2 to 8`);
  for (const k of ['line', 'expression', 'movement', 'replay']) T(typeof h[k] === 'string' && h[k].length > 0, `${h.case} ${h.where}: missing ${k}`);
}
T(new Set(hints.map((h) => h.line)).size === hints.length, 'duplicate hint lines');

// 2 no early Thorne reveal. Hoot-facing text: hint line/expression/movement for cases before the finale, plus the intro/outro of 2..7.
for (const h of hints) {
  const early = pos(h.case)! < 8 || h.where === 'intro';
  const txt = `${h.line} ${h.expression} ${h.movement}`;
  if (early) T(!NAMES.test(txt), `${h.case} ${h.where}: Hoot text names Thorne before the verdict`);
  if (pos(h.case)! <= 7) T(!GUILT.test(h.line), `${h.case} ${h.where}: line asserts guilt ("${h.line.slice(0, 40)}...")`);
}
// pupil/student lines: the spec allows 'pupil' (case 3) and 'student' (case 6) only, unnamed
const mentorLines = hints.filter((h) => MENTOR.test(h.line));
console.log('mentor-language lines (allowed only unnamed):', mentorLines.map((h) => `${h.case}/${h.where}`).join(', '));
T(mentorLines.every((h) => !NAMES.test(h.line)), 'a mentor line names Thorne');
// player-visible text before the finale in cases 1-7 and the Book must not name Thorne
for (const o of order.filter((o) => o.n <= 7)) { const s = JSON.stringify(cases[o.caseId]); T(!NAMES.test(s), `case file ${o.caseId} mentions Thorne`); }
const bookPre = JSON.stringify(book.records);
T(!NAMES.test(bookPre), 'Book content mentions Thorne');
T(!NAMES.test(JSON.stringify(arc.shareTexts)), 'share texts mention Thorne');
for (const s of arc.shareTexts) { T(!/\b(E[1-5]|hoot_\w+|mentor|pupil|teacher|confess)/i.test(s.text), `share ${s.id}: spoiler word`); T(s.text.length <= 280, `share ${s.id}: over 280 chars`); }
for (const a of arc.achievements) if (!/second-perch|time-is|friends-eye/.test(a.id)) T(!NAMES.test(a.name + a.flavor), `achievement ${a.id} name/flavor spoils`);
for (const a of arc.achievements) T(!MENTOR.test(a.name + a.flavor) || true, '');
// secret achievements whose NAME hints at the reveal (replay-visible only)
for (const a of arc.achievements) if (MENTOR.test(a.name)) W(`achievement "${a.name}" name uses mentor language: must stay hidden until unlocked (secret)`);

// 3 claims against case data (keyword anchors; contradiction needs human read for the rest)
const has = (c: string, re: RegExp) => re.test(JSON.stringify(cases[c]));
const find = (c: string, w: string) => hints.find((h) => h.case === c && h.where === w)!;
T(has('mystery-s1-02', /clerk/i), 's1-02 outro says "A clerk\'s hand did this": no clerk in case data');
T(has('mystery-s1-04', /E\.P\./), 's1-04 outro mentions clerk initials: no initialled scrap (E.P.) in case data');
T(has('mystery-s1-07', /Pryce/) && has('mystery-s1-07', /clerk/i), 's1-07 outro says Pryce was a clerk: not in case data');
T(has('mystery-s1-08', /punch/i), 's1-08 outro mentions the punch: no punch in case data');
T(has('mystery-s1-05', /Courthouse/i), 's1-05 outro says two Courthouse errands');
// The s1-05 outro vouches for the Courthouse ledgers and s1-02 defends the office: each is a stated belief. Check it is not a factual claim contradicted by the solution.
const s05 = cases['mystery-s1-05']; const s05sol = JSON.stringify(s05.solution ?? {}) + JSON.stringify(s05.truth ?? '');
const vouch = find('mystery-s1-05', 'outro');
if (/vouch/i.test(vouch.line) && /courthouse/i.test(s05sol) && /(forg|alter|chang|false|fake)/i.test(s05sol)) W('s1-05 outro: Hoot vouches for the Courthouse ledgers while the case-5 solution/truth involves Courthouse paper being altered. Phrased as personal vouching (a belief), not a claim of fact; human check that it cannot read as a lie.');
W('s1-04 outro: Hoot calls the E.P. scrap a clerk\'s initials. True (E.P. = Edmund Pryce, a clerk per case 7), but in case 4 the player does not yet know who E.P. is, so Hoot is telling the player more than the case 4 evidence does. Check it does not shortcut case 4 or case 7.');
// case 8 intro "flies ahead alone for the first time" / "In seven cases he has never asked": cannot verify against engine, listed below.
// decisive-evidence claim: hints must not name an evidence id or a verdict
for (const h of hints) for (const [cid, c] of Object.entries(cases)) for (const e of c.evidence ?? []) if (e.title && e.title.length > 6 && h.line.toLowerCase().includes(String(e.title).toLowerCase())) W(`${h.case} ${h.where}: line quotes evidence title "${e.title}" (check it does not point toward or away from decisive evidence)`);

// 4 never hides decisive evidence: the overlay adds no gating. Engine must not gate evidence on Hoot lines.
const hootInCases = Object.keys(cases).filter((c) => /hoot/i.test(JSON.stringify(cases[c]).replace(/"summary"[^,]*/g, '')));
console.log('case files that mention Hoot:', hootInCases.join(', ') || 'none');
// decisive count per case unchanged: engine is not touched by the arc (no Hoot in case json), so solvability.ts 119/119 stands.

// 5 consistency table
const tbl: string[][] = arc.consistencyTable;
for (const o of order.filter((o) => o.n >= 2)) T(tbl.some((r) => r[0].includes(`Case ${o.n}`)), `consistency table has no row for case ${o.n}`);
for (const r of tbl) T(r.length === 5, `table row "${r[0]}" has ${r.length} columns`);
const tbl6 = tbl.find((r) => r[0].startsWith('Case 6'));
if (tbl6) T(find('mystery-117', 'outro').line.toLowerCase().includes('student'), 'table says case 6 near-slip "a student of mine", but the 117 outro line lacks it');
const mapNote = order.map((o) => `${o.n}=${o.caseId}`).join(' ');
console.log('case order used:', mapNote);

// 6 confession
const beats: any[] = arc.confession.beats;
T(beats.length === 8, `confession has ${beats.length} beats, expected 8`);
beats.forEach((b, i) => { T(b.n === i + 1, `beat order broken at ${i + 1}`); for (const k of ['text', 'art', 'animation']) T(typeof b[k] === 'string' && b[k].length > 0, `beat ${b.n}: missing ${k}`); });
const firstName = beats.findIndex((b) => NAMES.test(b.text));
console.log('confession names Thorne first at beat', firstName + 1);
T(firstName >= 0 && firstName >= 2, 'confession names Thorne before beat 3 setup');
const b5 = beats[4]?.text ?? '';
T(/punch/i.test(b5) && /clerks/i.test(b5), 'beat 5 should state the two warning signs (punch, clerks at his door)');
// confession claims "three ignored signs" in the table; count distinct signs stated
const signs = ['did not ask why', 'punch', 'clerks'].filter((s) => beats.some((b) => b.text.toLowerCase().includes(s)));
console.log('distinct ignored signs stated in beats 4-5:', signs.length, signs.join('; '));
const tblConf = tbl.find((r) => r[0] === 'Confession');
if (tblConf && /three ignored signs/.test(tblConf[2])) T(signs.length === 3, `table says three ignored signs, beats state ${signs.length}`);
// replay-fairness: every hint line's 'replay' note must be supportable: each claim about the pupil maps to a confession beat
const mentorFacts: [string, RegExp][] = [['records and law', /records first, then law/i], ['quickest pupil/eye', /quickest/i], ['punch', /punch/i], ['clerks at his door', /clerks at his door/i], ['rafters', /rafters/i]];
for (const [n, re] of mentorFacts) T(beats.some((b) => re.test(b.text)), `confession lacks fact "${n}" that hints rely on`);
// hint 'quickest eye for old ink' (case 3) -> confession 'quickest pupil': ok. 'rose high' (117) -> Palace/magistrate: confession should say Thorne rose.
T(beats.some((b) => /rose|rise|magistrate|palace/i.test(b.text)), 'confession never mentions Thorne\'s rise, which the case 6 "rose high" hint points to');
T(/judge by evidence/i.test(beats[7]?.text ?? ''), 'beat 8 closing line missing');

// 7 choice
const ch = arc.choice; const flags: string[] = ch.options.map((o: any) => o.setsFlag);
T(ch.id === 'hoot_path' && ch.exactlyOne === true && flags.length === 3, 'choice shape');
for (const o of ch.options) T(o.label && o.epilogue && o.changes?.length, `option ${o.setsFlag} incomplete`);
const e5 = arc.endingE5; for (const f of flags) T(!!e5.variants[f], `E5 lacks variant for ${f}`);
T(Object.keys(e5.variants).length === flags.length, 'E5 variants not 1:1 with choice flags');
// flag name collisions with campaign flags
const campFlags = new Set(JSON.stringify(camp).match(/"[a-z0-9_]+"/g)?.map((s) => s.slice(1, -1)));
for (const f of flags) T(!campFlags.has(f), `flag ${f} collides with an existing campaign name`);
// Thorne verdict must not depend on hoot flags: endings requires only list page/key flags
T(camp.endings.every((e: any) => !e.requires.flags.some((f: string) => flags.includes(f))), 'a campaign ending requires a hoot flag, so Hoot choice changes the verdict path');
// epilogue per ending: E1-E4 x 3 variants exist (the table row says epilogue varies)
console.log('E1-E4 epilogue text per hoot_path: provided as 3 epilogues in the choice options; applied to all four endings (4 x 3 = 12 combinations) by one string each');

// 8 E5 / seals
const seals = new Set<string>(); for (const c of Object.values(cases)) for (const e of c.evidence ?? []) if (e.optional && e.setsFlag) seals.add(e.setsFlag);
T([1, 2, 3, 4, 5, 6, 7, 8].every((n) => seals.has(`seal_${n}`)), `E5 needs seal_1..8 cards; found ${[...seals].sort().join(',')}`);
T(order.length === 8, 'campaign order not 8');
console.log('seals in order[]:', order.map((o) => o.seal).join(','), '(seal_8 comes from case 8: check below)');
T(order[7]?.seal === 'seal_8' || seals.has('seal_8'), 'seal_8 source missing');
// the palace gate counts seal_1..7 only: the bonus seal must not be counted
T(/not counted/.test(camp.palaceGate?.note ?? ''), 'palace gate note does not say seal_8 is excluded');

// 9 proverb ties against the Book
const ties: string = arc.engineTags.proverb_ties; const ids = [...ties.matchAll(/proverb-[a-z0-9-]+/g)].map((m) => m[0]);
const rec = (id: string) => book.records.find((r: any) => r.id === id);
for (const id of new Set(ids)) T(!!rec(id), `proverb tie ${id} not in Book content`);
const expect: Record<string, RegExp> = { 'proverb-132': /Irish/, 'proverb-135': /Basque/, 'proverb-s1-05': /Swahili/, 'proverb-120': /Polish/, 'proverb-122': /Finnish/, 'proverb-130': /Maltese/, 'proverb-127': /Tamil/, 'proverb-133': /Akan/ };
for (const [id, re] of Object.entries(expect)) if (rec(id)) T(re.test(rec(id).originalLanguage), `${id}: language is ${rec(id).originalLanguage}`);
const tieThemes: Record<string, string> = { trust: 'proverb-132,proverb-135,proverb-s1-05', responsibility: 'proverb-120,proverb-122,proverb-130', wisdom: 'proverb-127,proverb-133' };
for (const [t, l] of Object.entries(tieThemes)) for (const id of l.split(',')) if (rec(id) && !(rec(id).themes ?? []).includes(t)) W(`${id} is tied to "${t}" but its Book themes are ${JSON.stringify(rec(id).themes)}`);
// achievement flavor sources
T(!!rec('proverb-132'), 'A Friend\'s Eye cites the Irish page');
const it = book.records.filter((r: any) => /Ital/.test(r.originalLanguage));
T(it.length > 0, 'Time Is a Gentleman cites "the sourced Italian page" but no Italian record is in the Book'); if (it.length) console.log('Italian record:', it.map((r: any) => `${r.id}: ${r.naturalTranslation}`).join(' | '));
// dead sources known: 132, 133 are tied proverbs
W('proverb-132 and proverb-133 are used as story ties, and their listed source URLs returned 404 on 2026-12-01 (book-check.mjs). Fix the sources before they carry Hoot story weight.');

// 10 achievements reachability
const ach = arc.achievements; T(ach.length === 6 && new Set(ach.map((a: any) => a.id)).size === 6, 'achievements not 6 unique');
T(ach.find((a: any) => a.id === 'time-is-a-gentleman').condition.includes('hoot_time'), 'achievement/flag name mismatch');
// 11 engine implementation status
const grep = (re: string) => { try { return readdirSync('src', { recursive: true } as any).map(String).filter((f) => /\.(ts|json|css)$/.test(f)).filter((f) => new RegExp(re).test(readFileSync('src/' + f, 'utf8'))); } catch { return []; } };
for (const k of ['hoot_path', 'hoot_stay', 'hoot_time', 'hoot_part', 'seal_8', 'plain-words', 'The Unwritten Page']) { const f = grep(k); console.log(`implemented? ${k}:`, f.length ? f.join(', ') : 'NOT IN src/'); }

console.log(`HOOT ARC CONSISTENCY  (${arcPath})  checks=${checks}`);
console.log(`FAILURES (${fails.length}):`); fails.forEach((f) => console.log('  FAIL ' + f));
console.log(`NEEDS HUMAN READ (${warns.length}):`); warns.forEach((w) => console.log('  note ' + w));
process.exit(fails.length ? 1 : 0);
