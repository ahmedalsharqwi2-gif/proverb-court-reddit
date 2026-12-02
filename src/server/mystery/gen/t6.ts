/** Template 1: Means and Presence. The culprit held a key AND was at the scene. Others each fail one test. */
import type { Fact, Model } from './core.ts';
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Item, Spec } from './assemble.ts';
export const MOTIVES: Array<{ id: string; say: string }> = [
  { id: 'debt', say: 'I owe money and the owner would not wait for it.' },
  { id: 'rivalry', say: 'We have been rivals for the same customers for years.' },
  { id: 'demotion', say: 'I was passed over for a better post and I have not forgotten it.' },
  { id: 'family-need', say: 'My family has had a hard season and money is short.' },
  { id: 'insult', say: 'The owner spoke harshly to me in public and I still feel it.' },
  { id: 'ambition', say: 'I want a stall of my own and I am saving for it.' },
  { id: 'old-grudge', say: 'There is an old quarrel between our families about a boundary.' },
  { id: 'fear', say: 'I was afraid of losing my place after the last bad month.' },
];
export const KINDS = ['receipt', 'scene', 'letter', 'object', 'map', 'diary'];


type Theme = { id: string; title: string; setting: string; place: string; object: string; objectCap: string; key: string; maker: string; entry: string; token: string; log: string; aways: string[]; roles: string[]; grievances: string[]; fillers: Array<[string, string, string, string]>; wit: string; witRole: string };
const THEMES: Theme[] = [
  { id: 'orchard', title: 'The Picked Crate', setting: 'Fig Orchard Road, a made-up road of orchards and packing sheds', place: 'the packing shed', object: 'the crate of early figs', objectCap: 'The crate', key: 'shed key', maker: 'blacksmith', entry: 'the loading hatch', token: 'strip of sacking', log: 'orchard gate book',
    aways: ['the market at the crossroads', 'a harvest supper in the next village', 'the night watch hut', 'a cousin\'s farm by the river'], roles: ['picker', 'packer', 'cart driver', 'tally boy', 'orchard guard'],
    grievances: ['picking turns', 'a late wage', 'a borrowed ladder'], wit: 'Salma', witRole: 'Honey seller',
    fillers: [['Picking tally', 'diary', 'A tally of baskets.', 'Baskets picked each day this week. The counts add up.'], ['Ladder rack', 'object', 'A rack of ladders.', 'All ladders present and dry. None moved.'], ['Shed floor', 'scene', 'Straw and boards.', 'Trampled by many feet over the week. Nothing separates one person from another.'], ['Weather note', 'letter', 'A note pinned to a beam.', 'A reminder that rain is due. Nothing to do with the crate.']] },
  { id: 'bindery', title: 'The Pressed Ledger', setting: 'Binders\' Passage, a made-up passage of book workshops', place: 'the bindery', object: 'the master ledger', objectCap: 'The ledger', key: 'bindery key', maker: 'key cutter', entry: 'the skylight stair', token: 'thread of waxed cord', log: 'visitor board',
    aways: ['the paper fair across town', 'a reading evening at the teahouse', 'a friend\'s workshop on the next street', 'the evening prayer hall steps'], roles: ['apprentice binder', 'paper carrier', 'glue boiler', 'delivery girl', 'night sweeper'],
    grievances: ['a spoiled batch of paste', 'a shared press', 'a late order'], wit: 'Hoda', witRole: 'Lamp seller',
    fillers: [['Press screw', 'object', 'A big wooden screw.', 'Greased and untouched. Nobody used it that night.'], ['Order book', 'diary', 'A book of orders.', 'Orders for the month, all in order. The master ledger is not listed as lent out.'], ['Paste pot', 'object', 'A pot on a stove.', 'Cold and crusted. Not used for days.'], ['Stair rail', 'scene', 'A rail along the stair.', 'Worn smooth by hands. No fresh marks.']] },
  { id: 'teahouse', title: 'The Tea House Takings', setting: 'Mint Alley, a made-up alley of tea houses and sweet shops', place: 'the tea house', object: 'the tin of weekly takings', objectCap: 'The tin', key: 'cash tin key', maker: 'tinsmith', entry: 'the kitchen door', token: 'mint stem', log: 'alley watch book',
    aways: ['a sister\'s engagement party', 'the all-night coffee stall', 'the bath house by the square', 'a sick friend\'s house'], roles: ['tea server', 'dishwasher', 'sweets runner', 'cook\'s helper', 'coal boy'],
    grievances: ['coal costs', 'a broken tray', 'who closes up'], wit: 'Layla', witRole: 'Bread seller',
    fillers: [['Order slate', 'object', 'A slate of orders.', 'Wiped clean each evening. Nothing written.'], ['Tea sacks', 'object', 'Sacks by the wall.', 'Counted. None missing.'], ['Floor tiles', 'scene', 'Patterned tiles.', 'Swept and mopped. No marks worth noting.'], ['Menu board', 'letter', 'A painted board.', 'Prices from last season. Not relevant.']] },
];

const phr = {
  accessKey: (t: Theme, n: string, ev: boolean) => ev ? `A ${t.maker}'s slip: a copy of the ${t.key} was cut and collected by ${n}.` : `I watched ${n} collect a fresh copy of the ${t.key} from the ${t.maker}, days before.`,
  accessNone: (t: Theme, n: string, ev: boolean) => ev ? `The key register for ${t.place} shows ${n} was never given a ${t.key} and held no copy.` : `${n} never held a ${t.key}. The owner makes everyone wait at the door.`,
  scene: (t: Theme, n: string, ev: boolean) => ev ? `${n}'s ${t.token} was found trodden into the dust by ${t.entry}.` : `Before sunrise I saw ${n} at ${t.entry}, hurrying away from ${t.place}.`,
  away: (t: Theme, n: string, aw: string, ev: boolean) => ev ? `A signed ${t.log} puts ${n} at ${aw} all night.` : `${n} was at ${aw} with me until the small hours.`,
};
const short = {
  accessKey: (n: string) => `A copy of the key existed and went to ${n}.`, accessNone: (n: string) => `${n} had no key.`,
  scene: (n: string) => `${n} was at the scene in the dark hours.`, away: (n: string, aw: string) => `${n} was away at ${aw}.`,
};

export function build(rng: Rng): (Spec & { meta: { motive: string } }) | null {
  const t = rng.pick(THEMES); const motives = rng.shuffle(MOTIVES);
  const names = rng.shuffle(NAMES); const nSusp = 3;
  const roles = rng.shuffle(t.roles);
  const sus = Array.from({ length: nSusp }, (_, i) => ({ id: `s${i}`, name: names[i]!, role: roles[i]!, away: t.aways[i % t.aways.length]! }));
  const culpritIdx = rng.int(nSusp); const culprit = sus[culpritIdx]!.id;
  // profile per innocent: which test they fail. both = fails both (only in 4-suspect variant)
  const innocents = rng.shuffle(sus.filter((x) => x.id !== culprit));
  const failsAccess = new Set<string>(), failsPres = new Set<string>();
  innocents.forEach((x, i) => { if (i === 0) failsPres.add(x.id); else if (i === 1) failsAccess.add(x.id); else { failsAccess.add(x.id); failsPres.add(x.id); } });
  const facts: Array<{ f: Fact; txt: (ev: boolean) => string; short: string }> = [];
  for (const s of sus) {
    const hasKey = !failsAccess.has(s.id), there = !failsPres.has(s.id);
    facts.push({ f: { s: s.id, a: 'access', v: hasKey ? 'key' : 'none' }, txt: (ev) => (hasKey ? phr.accessKey(t, s.name, ev) : phr.accessNone(t, s.name, ev)), short: hasKey ? short.accessKey(s.name) : short.accessNone(s.name) });
    facts.push({ f: { s: s.id, a: 'presence', v: there ? 'scene' : 'away' }, txt: (ev) => (there ? phr.scene(t, s.name, ev) : phr.away(t, s.name, s.away, ev)), short: there ? short.scene(s.name) : short.away(s.name, s.away) });
  }
  // some facts are never reported (the world has more truth than the case reveals)
  const keep = facts.filter((x) => x.f.s === culprit || rng.chance(0.85));
  const groups = groupFacts(rng, keep, 6);
  // one evidence reveals both constraints; one slot kept out of the evidence pool
  let evUsed = 0, witUsed = 0; const evCap = 1 + rng.int(2); const items: Item[] = [];
  const evTitles = ['Gate and lock check', 'Key register', 'Craftsman slip', 'Night log', 'Scene scrap', 'Courtyard dust', 'Quay note', 'Watch note'];
  const glances = ['A small paper, folded twice.', 'Something noticed on the ground.', 'A page from a book.', 'A scrap with writing.', 'A mark at the edge of the scene.'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.5)); // 4 evidence slots for facts + 1 cons + 1 filler
    const finalEv = useEv;
    const text = g.map((x) => x.txt(finalEv)).join(' ');
    const note = g.map((x) => x.short).join(' ');
    const id = `f${gi}`;
    if (finalEv && evUsed < evCap) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: `${evTitles[(gi + rng.int(3)) % evTitles.length]} ${gi + 1}`, kind: rng.pick(KINDS), glance: glances[evUsed % glances.length]!, detail: text } }); }
    else if (witUsed < 4) { witUsed++; const w = items.filter((i) => i.kind === 'q' && i.q!.characterId === 'wit').length; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['What did you see that night?', 'Who do you know of in this matter?', 'Is there anything you can tell me about the others?', 'What do you remember from the days before?'][w % 4]!, answer: text } }); }
  });
  // evidence titles must be unique
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title.replace(/ \d+$/, ''); while (seen.has(ti)) ti += ' (' + (k + 1) + ')'; seen.add(ti); i.ev!.title = ti; });
  // constraints evidence
  items.push({ id: 'lockcheck', kind: 'e', src: { ref: 'e:lockcheck', reliable: true, facts: [], cons: [{ a: 'access', allowed: ['key'] }, { a: 'presence', allowed: ['scene'] }], claims: [], note: 'The lock was opened with a key and the loss happened at the scene in the dark hours.' },
    ev: { title: `The lock of ${t.place}`, kind: 'object', glance: 'A lock and a door, inspected.', detail: `No pry marks and no scratches. The lock was opened with a key. ${t.objectCap} left through ${t.entry} in the dark hours, so whoever took it held a key and was there.` } });
  // suspect claims (lies for the culprit, truths for the others) and distractor motive questions
  const claimSummaries: Record<string, string> = {}; const fillers: Item[] = [];
  for (const s of sus) {
    const isC = s.id === culprit;
    const hasKey = !failsAccess.has(s.id), there = !failsPres.has(s.id);
    const claimedKey = isC ? 'none' : hasKey ? 'key' : 'none', claimedPres = isC ? 'away' : there ? 'scene' : 'away';
    const aText = claimedKey === 'key' ? `Yes, I have a copy of the ${t.key}. I use it for my work.` : `No. I have never had a ${t.key}. Ask anyone.`;
    const pText = claimedPres === 'scene' ? `I was near ${t.place} that night. I live close by.` : `I was at ${s.away} all night. Ask anyone there.`;
    const ra = `q:${s.id}-key`, rp = `q:${s.id}-where`;
    items.push({ id: `${s.id}-key`, kind: 'q', src: { ref: ra, reliable: false, facts: [], cons: [], claims: [{ s: s.id, a: 'access', v: claimedKey }], note: `${s.name}'s own answer about the key.` }, q: { characterId: s.id, text: `Do you hold a ${t.key}?`, answer: aText } });
    items.push({ id: `${s.id}-where`, kind: 'q', src: { ref: rp, reliable: false, facts: [], cons: [], claims: [{ s: s.id, a: 'presence', v: claimedPres }], note: `${s.name}'s own answer about that night.` }, q: { characterId: s.id, text: 'Where were you that night?', answer: pText } });
    if (isC) { claimSummaries[ra] = `${s.name} says they never had a key, but a reliable finding shows a copy went to them.`; claimSummaries[rp] = `${s.name} says they were away at ${s.away}, but a reliable finding puts them at the scene.`; }
    fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Anything weighing on you lately?', answer: `${motives[Number(s.id.slice(1))]!.say} I argued over ${rng.pick(t.grievances)} too, but that is all.` } });
  }
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const cs = sus.find((s) => s.id === culprit)!;
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Works around ${t.place}.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness with a stall nearby.' }];
  const model: Model = { domain: 'attr', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    meta: { motive: motives[Number(culprit.slice(1))]!.id },
    template: 'means-presence-2', theme: t.id, title: t.title, setting: t.setting,
    intro: `${t.objectCap} is gone from ${t.place}. One of ${nSusp === 3 ? 'three' : 'four'} people named below is responsible. ${characters.length} people can tell you something. You may ask {budget} questions in all, so choose with care. Evidence is free to inspect.`,
    characters, verdicts: sus.map((s) => ({ id: s.id, text: `${s.name}, the ${s.role}, took ${t.object}` })),
    reasons: { correct: 'Their own account is contradicted by independent findings, and those findings show they had a key and were at the scene.',
      wrong: ['They had a reason to be angry with the owner, which is enough.', 'The door was not forced, so the owner must have done it.', 'They live nearest, so they must have had the chance.'] },
    items, fillers, model, claimSummaries, secrets: ['key', 'copy', 'dark hours'],
    truth: `${cs.name} held a copy of the ${t.key} and was at ${t.place} in the dark hours, then lied about both. ${sus.filter((s) => s.id !== culprit).map((s) => (failsAccess.has(s.id) && failsPres.has(s.id) ? `${s.name} had no key and was away.` : failsAccess.has(s.id) ? `${s.name} had no key.` : `${s.name} was away at ${s.away}.`)).join(' ')}`,
    explanation: `The lock showed a key was used and the loss happened at the scene. Only one person passes both tests. A motive or a quarrel proves nothing, and what people say about themselves counts only when independent findings agree.`,
    culpritName: cs.name,
  };
}
