// @ts-nocheck: vendored generator, checked by tools/test-procedural.ts instead
/** Template 4: Arrival Order. Relational reasoning: pairwise "arrived before" findings must fix who came in the middle. */
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Fact, Model } from './core.ts';
import type { Item, Spec } from './assemble.ts';

type Theme = { id: string; title: string; setting: string; place: string; object: string; objectCap: string; log: string; roles: string[]; wit: string; witRole: string; visit: string; grievances: string[]; fillers: Array<[string, string, string, string]> };
const THEMES: Theme[] = [
  { id: 'well', title: 'The Emptied Offering Box', setting: 'The Well Square, a made-up village square with a covered well', place: 'the well house', object: 'the coin box', objectCap: 'The coin box', log: 'visitor tally', visit: 'came to the well house',
    roles: ['water bearer', 'goat herder', 'seed seller', 'mason', 'letter carrier'], wit: 'Granny Ruth', witRole: 'Bread seller', grievances: ['a shared bucket', 'a late turn at the well'],
    fillers: [['Bucket rope', 'object', 'A rope on a hook.', 'Old and frayed from use. It was not touched that day.'], ['Well steps', 'scene', 'Stone steps worn by feet.', 'Many footprints, all mixed and dry. Nothing that separates one person from another.'], ['Village notice', 'letter', 'A paper nailed to a post.', 'A notice about the market day. It has nothing to do with the box.'], ['Lantern hook', 'object', 'A hook by the door.', 'Empty that morning.']] },
  { id: 'school', title: 'The Missing Class Funds', setting: 'Palm Street School, a made-up small school with one schoolroom', place: 'the schoolroom', object: 'the class fund jar', objectCap: 'The jar', log: 'door register', visit: 'came to the schoolroom',
    roles: ['assistant teacher', 'caretaker', 'cleaner', 'book seller', 'water boy'], wit: 'Rosa', witRole: 'Tea seller', grievances: ['a broken desk', 'a shared broom'],
    fillers: [['Class roll', 'diary', 'A roll of names.', 'Attendance for the month. Complete and tidy.'], ['Chalk tray', 'object', 'A tray of chalk.', 'Chalk dust only. Nothing out of place.'], ['Window latch', 'object', 'A latch on a shutter.', 'Closed and stiff with rust. It had not been opened.'], ['Desk row', 'scene', 'The rows of desks.', 'Straight and dusty, as usual.']] },
  { id: 'dock', title: 'The Light Cargo Crate', setting: 'The Salt Quay, a made-up dock with a customs shed', place: 'the customs shed', object: 'the sealed crate', objectCap: 'The crate', log: 'shed book', visit: 'came to the customs shed',
    roles: ['porter', 'rope handler', 'clerk\'s runner', 'boat cleaner', 'cart driver'], wit: 'Ingrid', witRole: 'Fish seller', grievances: ['a docking turn', 'a missed wage'],
    fillers: [['Manifest', 'receipt', 'A folded manifest.', 'The crate is listed with the right weight at loading.'], ['Shed floor', 'scene', 'Planks and sand.', 'Trampled by many boots. No single set stands out.'], ['Rope seal', 'object', 'A cord seal.', 'Matches the seal logged at loading. Not the issue.'], ['Tide board', 'object', 'A board with tide times.', 'Posted that morning, untouched.']] },
];

export function build(rng: Rng): Spec | null {
  const t = rng.pick(THEMES); const names = rng.shuffle(NAMES); const roles = rng.shuffle(t.roles);
  const order = rng.shuffle([0, 1, 2]).map((i) => ({ id: `s${i}`, name: names[i], role: roles[i] })); // true arrival order
  const sus = [...order].sort((a, b) => a.id.localeCompare(b.id));
  const [A, B, C] = order; const culprit = B.id;
  const mk = (x: typeof A, y: typeof A): { f: Fact; txt: (ev: boolean) => string; short: string } => ({ f: { s: x.id, a: 'before', v: y.id }, txt: (ev) => (ev ? `The ${t.log} lists ${x.name} before ${y.name}.` : `${x.name} was already at ${t.place} when ${y.name} arrived.`), short: `${x.name} arrived before ${y.name}.` });
  const base = [mk(A, B), mk(B, C), mk(A, C)];
  const facts = [...base, ...rng.shuffle(base).slice(0, 2)]; // duplicates give alternative sources
  const groups = groupFacts(rng, facts, 6);
  const items: Item[] = []; let evUsed = 0, witUsed = 0; const evCap = rng.int(2);
  const evTitles = ['Gate tally', 'Door note', 'Visitor slip', 'Arrival page'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.4));
    const text = g.map((x) => x.txt(useEv)).join(' '); const note = g.map((x) => x.short).join(' '); const id = `f${gi}`;
    if (useEv) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: `${evTitles[(gi + evUsed) % evTitles.length]}`, kind: 'letter', glance: ['A page with names.', 'A slip with a few lines.', 'A list in rough writing.'][evUsed % 3], detail: text } }); }
    else if (witUsed < 4) { witUsed++; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['Who did you see come and go?', 'What do you remember of the line of visitors?', 'Who was there before whom?', 'Anything else about that morning?'][witUsed - 1], answer: text } }); }
  });
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title; while (seen.has(ti)) ti += ` ${k + 2}`; seen.add(ti); i.ev!.title = ti; });
  items.push({ id: 'checked', kind: 'e', src: { ref: 'e:checked', reliable: true, facts: [], cons: [{ a: 'rank', allowed: ['1'] }], claims: [], note: `${t.objectCap} was safe after the first visitor and gone before the last visitor, so it was taken by the middle visitor.` },
    ev: { title: `The state of ${t.object}`, kind: 'scene', glance: 'The place, checked at two moments.', detail: `${t.objectCap} was still in place after the first of the three visitors had come and gone. It was found missing when the last of the three arrived. Whoever took it came in between, as the second of the three.` } });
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
  for (const s of sus) fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Any quarrels lately?', answer: `Some grumbling about ${rng.pick(t.grievances)}. Nothing more.` } });
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Was one of the three who ${t.visit} that morning.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness who passes by every morning.' }];
  const model: Model = { domain: 'order', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    template: 'arrival-order', theme: t.id, title: t.title, setting: t.setting,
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
