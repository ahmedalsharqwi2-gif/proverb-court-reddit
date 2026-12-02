/** Template 4: Arrival Order. Relational reasoning: pairwise "arrived before" findings must fix who came in the middle. */
import type { Fact, Model } from './core.ts';
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Item, Spec } from './assemble.ts';

type Theme = { id: string; title: string; setting: string; place: string; object: string; objectCap: string; log: string; roles: string[]; wit: string; witRole: string; visit: string; grievances: string[]; fillers: Array<[string, string, string, string]> };
import { MOTIVES, KINDS } from './t6.ts';
const THEMES: Theme[] = [
  { id: 'mill', title: 'The Flour Account Tin', setting: 'The Water Mill, a made-up village mill beside a stream', place: 'the mill house', object: 'the flour account tin', objectCap: 'The tin', log: 'mill door tally', visit: 'came to the mill house',
    roles: ['sack carrier', 'stone dresser', 'miller\'s nephew', 'cart hand', 'stream keeper'], wit: 'Umm Tamer', witRole: 'Egg seller', grievances: ['a late turn at the stones', 'a shared cart'],
    fillers: [['Stone dress book', 'diary', 'A book of notes.', 'Notes on dressing the stones. Regular and dull.'], ['Grain hopper', 'object', 'A wooden hopper.', 'Half full of grain. Not touched.'], ['Mill floor', 'scene', 'Dusty boards.', 'White with flour. Many footprints, none that stand out.'], ['Water gate', 'object', 'A gate on the stream.', 'Open at the usual level. Nothing to do with the tin.']] },
  { id: 'bell', title: 'The Bell Fund Box', setting: 'The Clock Square, a made-up square with a bell tower', place: 'the bell tower', object: 'the bell fund box', objectCap: 'The box', log: 'tower stair book', visit: 'climbed the bell tower',
    roles: ['bell ringer', 'clock winder', 'lamp trimmer', 'pigeon keeper', 'stair sweeper'], wit: 'Noura', witRole: 'Tea seller', grievances: ['ringing turns', 'a stuck door'],
    fillers: [['Bell rope', 'object', 'A thick rope.', 'Worn but sound. It was not used that morning.'], ['Clock case', 'object', 'A case of gears.', 'Wound the day before. Ticking steadily.'], ['Stair landing', 'scene', 'A landing with a window.', 'Dust and feathers. Nothing else.'], ['Prayer-time board', 'letter', 'A board with times.', 'Posted for the week. Not relevant.']] },
  { id: 'scale', title: 'The Short Weighing Post', setting: 'The Camel Scales, a made-up weighing post at a market gate', place: 'the weighing post', object: 'the fee purse', objectCap: 'The purse', log: 'gate slate', visit: 'came to the weighing post',
    roles: ['weigher', 'gate boy', 'camel handler', 'scribe', 'water seller'], wit: 'Salma', witRole: 'Date seller', grievances: ['an unfair queue', 'a disputed weight'],
    fillers: [['Weight stones', 'object', 'A row of stones.', 'Checked against the market standard. All true.'], ['Queue rope', 'object', 'A rope on posts.', 'Sagging. It was used as always.'], ['Post ground', 'scene', 'Packed dirt.', 'Hoof marks of every kind. Nothing useful.'], ['Fee list', 'letter', 'A list of fees.', 'The fees for the week. All paid on time.']] },
];

export function build(rng: Rng): (Spec & { meta: { motive: string } }) | null {
  const t = rng.pick(THEMES); const motives = rng.shuffle(MOTIVES); const names = rng.shuffle(NAMES); const roles = rng.shuffle(t.roles);
  const order = rng.shuffle([0, 1, 2]).map((i) => ({ id: `s${i}`, name: names[i]!, role: roles[i]! })); // true arrival order
  const sus = [...order].sort((a, b) => a.id.localeCompare(b.id));
  const [A, B, C] = order as [(typeof order)[number], (typeof order)[number], (typeof order)[number]]; const culprit = B.id;
  const mk = (x: typeof A, y: typeof A): { f: Fact; txt: (ev: boolean) => string; short: string } => ({ f: { s: x.id, a: 'before', v: y.id }, txt: (ev) => (ev ? `The ${t.log} lists ${x.name} before ${y.name}.` : `${x.name} was already at ${t.place} when ${y.name} arrived.`), short: `${x.name} arrived before ${y.name}.` });
  const base = [mk(A, B), mk(B, C), mk(A, C)];
  const facts = [...base, ...rng.shuffle(base).slice(0, 2)]; // duplicates give alternative sources
  const groups = groupFacts(rng, facts, 6);
  const items: Item[] = []; let evUsed = 0, witUsed = 0; const evCap = rng.int(2);
  const evTitles = ['Gate tally', 'Door note', 'Visitor slip', 'Arrival page'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.4));
    const text = g.map((x) => x.txt(useEv)).join(' '); const note = g.map((x) => x.short).join(' '); const id = `f${gi}`;
    if (useEv) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: `${evTitles[(gi + evUsed) % evTitles.length]}`, kind: rng.pick(KINDS), glance: ['A page with names.', 'A slip with a few lines.', 'A list in rough writing.'][evUsed % 3]!, detail: text } }); }
    else if (witUsed < 4) { witUsed++; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['Who did you see come and go?', 'What do you remember of the line of visitors?', 'Who was there before whom?', 'Anything else about that morning?'][witUsed - 1]!, answer: text } }); }
  });
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title; while (seen.has(ti)) ti += ` ${k + 2}`; seen.add(ti); i.ev!.title = ti; });
  items.push({ id: 'checked', kind: 'e', src: { ref: 'e:checked', reliable: true, facts: [], cons: [{ a: 'rank', allowed: ['1'] }], claims: [], note: `${t.objectCap} was safe after the first visitor and gone before the last visitor, so it was taken by the middle visitor.` },
    ev: { title: `The state of ${t.object}`, kind: rng.pick(KINDS), glance: 'The place, checked at two moments.', detail: `${t.objectCap} was still in place after the first of the three visitors had come and gone. It was found missing when the last of the three arrived. Whoever took it came in between, as the second of the three.` } });
  const claimSummaries: Record<string, string> = {}; const fillers: Item[] = [];
  for (const s of sus) for (const o of sus) {
    if (o.id === s.id) continue;
    const trueSFirst = order.indexOf(s) < order.indexOf(o);
    const isC = s.id === culprit;
    // culprit lies about both neighbours: claims to be before A, and claims C before the culprit
    const claimSFirst = isC ? (o.id === A.id ? true : false) : trueSFirst;
    const ref = `q:${s.id}-${o.id}`; const claim: Fact = claimSFirst ? { s: s.id, a: 'before', v: o.id } : { s: o.id, a: 'before', v: s.id };
    const ans = claimSFirst ? `I got there first, before ${o.name}.` : `${o.name} got there first. I came after.`;
    items.push({ id: `${s.id}-${o.id}`, kind: 'q', src: { ref, reliable: false, facts: [], cons: [], claims: [claim], note: `${s.name}'s own answer about ${o.name}.` }, q: { characterId: s.id, text: `Who got to ${t.place} first, you or ${o.name}?`, answer: ans } });
    if (isC && (o.id === A.id || o.id === C.id)) claimSummaries[ref] = o.id === A.id ? `${B.name} says they arrived before ${A.name}, but reliable findings put ${A.name} first.` : `${B.name} says ${C.name} arrived before them, but reliable findings put ${C.name} after.`;
  }
  for (const s of sus) fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Anything weighing on you lately?', answer: `${motives[Number(s.id.slice(1))]!.say} Some grumbling about ${rng.pick(t.grievances)} too.` } });
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Was one of the three who ${t.visit} that morning.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness who passes by every morning.' }];
  const model: Model = { domain: 'order', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    meta: { motive: motives[Number(culprit.slice(1))]!.id },
    template: 'arrival-order-2', theme: t.id, title: t.title, setting: t.setting,
    intro: `${t.objectCap} was lost from ${t.place}. Exactly three people ${t.visit} that morning, one after another, and one of them is responsible. ${characters.length} people can tell you something. You may ask {budget} questions in all, so choose with care. Evidence is free to inspect.`,
    characters, verdicts: sus.map((s) => ({ id: s.id, text: `${s.name}, the ${s.role}, took ${t.object}` })),
    reasons: { correct: 'The state of the place fixes the thief as the second visitor, and reliable findings about who arrived before whom show it was them; their own account of the order is contradicted.',
      wrong: ['The first to arrive had the best chance, so it was them.', 'The last to arrive found it gone and looked too eager to explain.', 'They had a quarrel recently, so they had a motive.'] },
    items, fillers, model, claimSummaries, secrets: ['middle', 'second', 'in between'],
    truth: `The order of arrival was ${A.name}, then ${B.name}, then ${C.name}. ${t.objectCap} was in place after ${A.name} and gone when ${C.name} arrived, so ${B.name} took it. ${B.name} then lied about the order.`,
    explanation: `The state of the place gives a window: after the first visitor and before the last. Only the second visitor fits. The pairwise findings fix who that was, and a person's own account of the order counts only when reliable findings agree.`,
    culpritName: B.name,
  };
}
