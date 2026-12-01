// @ts-nocheck: vendored generator, strictness checked by tools/test-procedural.ts instead
/** Template 1: Means and Presence. The culprit held a key AND was at the scene. Others each fail one test. */
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Fact, Model, Src } from './core.ts';
import type { Item, Spec } from './assemble.ts';

type Theme = { id: string; title: string; setting: string; place: string; object: string; objectCap: string; key: string; maker: string; entry: string; token: string; log: string; aways: string[]; roles: string[]; grievances: string[]; fillers: Array<[string, string, string, string]>; wit: string; witRole: string };
const THEMES: Theme[] = [
  { id: 'spice', title: 'The Vanished Takings', setting: 'Spice Lane, a made-up market lane in an old walled city', place: 'the spice shop', object: 'the chest of festival takings', objectCap: 'The chest', key: 'iron shop key', maker: 'locksmith', entry: 'the back door', token: 'sandal strap', log: 'gate book',
    aways: ['a wedding on the east side', 'the night watch post', 'a sick aunt\'s house across the river', 'the bakery ovens'], roles: ['assistant', 'cloth seller next door', 'water carrier', 'apprentice', 'cart driver'],
    grievances: ['the rent for the shared wall', 'late mornings', 'a borrowed scale'], wit: 'Umm Hassan', witRole: 'Bread seller',
    fillers: [['Festival ledger', 'diary', 'A worn account book.', 'Takings of the festival days, counted twice. The sums balance and no debts are listed.'], ['Rent receipt', 'receipt', 'A slip from the landlord.', 'The shop rent is paid up to the end of the month. Nothing is owed.'], ['Sweepings', 'scene', 'A pile of swept dust.', 'Husks, thread ends and a dried petal. Nothing that points to anyone.'], ['Price chalkboard', 'object', 'A slate hung by the door.', 'The day\'s spice prices in chalk. Smudged by the morning damp.']] },
  { id: 'dye', title: 'The Missing Indigo', setting: 'Dyers\' Row, a made-up street of dye houses beside a canal', place: 'the dye house', object: 'the bolt of indigo cloth', objectCap: 'The bolt', key: 'storeroom key', maker: 'key cutter', entry: 'the canal gate', token: 'cord of blue thread', log: 'canal gate log',
    aways: ['the canal ferry landing', 'a naming-day party in the next district', 'the night market stalls', 'a cousin\'s workshop'], roles: ['vat keeper', 'rope seller', 'barge hand', 'pattern drawer', 'errand runner'],
    grievances: ['unpaid dye supplies', 'a spoiled batch', 'a borrowed ladder'], wit: 'Hoda', witRole: 'Lamp seller',
    fillers: [['Dye order book', 'diary', 'A stained order book.', 'Orders for the month. All paid, all delivered. The bolt was meant for a wedding order due next week.'], ['Vat measuring stick', 'object', 'A notched stick.', 'Marked in hand-widths. Nothing unusual on it.'], ['Rinse channel', 'scene', 'The drain by the wall.', 'Blue water, as always. It was running normally.'], ['Delivery tag', 'receipt', 'A tag tied to a hook.', 'A tag for a different order that was delivered on time.']] },
  { id: 'ferry', title: 'The Short Fare Box', setting: 'Old Ferry Landing, a made-up river crossing with a small ticket office', place: 'the ticket office', object: 'the fare box', objectCap: 'The box', key: 'cash drawer key', maker: 'metalsmith', entry: 'the side window', token: 'rope fibre', log: 'boat roster',
    aways: ['the far bank market', 'a funeral gathering for a neighbor', 'the night ferry run', 'the tea house on the quay'], roles: ['ticket clerk', 'rope handler', 'boat cleaner', 'tea seller', 'lamp lighter'],
    grievances: ['shift changes', 'a fare dispute', 'a missing oar'], wit: 'Layla', witRole: 'Fruit seller',
    fillers: [['Fare tally', 'diary', 'A tally sheet.', 'Daily fare counts tally with the boat crossings. No oddities in the earlier days.'], ['Timetable board', 'object', 'A painted board.', 'The day\'s crossing times, last repainted a month ago.'], ['Quay planks', 'scene', 'Wet boards by the landing.', 'Wear and tide marks, nothing fresh or special.'], ['Lantern', 'object', 'A hanging lantern.', 'Burned low and refilled by the lamp lighter as usual.']] },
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

export function build(rng: Rng): Spec | null {
  const t = rng.pick(THEMES);
  const names = rng.shuffle(NAMES); const nSusp = 3;
  const roles = rng.shuffle(t.roles);
  const sus = Array.from({ length: nSusp }, (_, i) => ({ id: `s${i}`, name: names[i], role: roles[i], away: t.aways[i % t.aways.length] }));
  const culpritIdx = rng.int(nSusp); const culprit = sus[culpritIdx].id;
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
  const evSlots = rng.shuffle([0, 1, 2, 3, 4].slice(0, 5)); let evUsed = 0, witUsed = 0; const evCap = 1 + rng.int(2); const items: Item[] = [];
  const evTitles = ['Gate and lock check', 'Key register', 'Craftsman slip', 'Night log', 'Scene scrap', 'Courtyard dust', 'Quay note', 'Watch note'];
  const kinds = ['receipt', 'scene', 'letter', 'object', 'map'];
  const glances = ['A small paper, folded twice.', 'Something noticed on the ground.', 'A page from a book.', 'A scrap with writing.', 'A mark at the edge of the scene.'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.5)); // 4 evidence slots for facts + 1 cons + 1 filler
    const finalEv = useEv;
    const text = g.map((x) => x.txt(finalEv)).join(' ');
    const note = g.map((x) => x.short).join(' ');
    const id = `f${gi}`;
    if (finalEv && evUsed < evCap) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: `${evTitles[(gi + rng.int(3)) % evTitles.length]} ${gi + 1}`, kind: kinds[evUsed % kinds.length], glance: glances[evUsed % glances.length], detail: text } }); }
    else if (witUsed < 4) { witUsed++; const w = items.filter((i) => i.kind === 'q' && i.q!.characterId === 'wit').length; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['What did you see that night?', 'Who do you know of in this matter?', 'Is there anything you can tell me about the others?', 'What do you remember from the days before?'][w % 4], answer: text } }); }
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
    fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Any quarrels lately?', answer: `${rng.pick(['A little.', 'Some words, yes.', 'Nothing serious.'])} We argued over ${rng.pick(t.grievances)}. It is the kind of thing that blows over.` } });
  }
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const cs = sus.find((s) => s.id === culprit)!;
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Works around ${t.place}.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness with a stall nearby.' }];
  const model: Model = { domain: 'attr', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    template: 'means-presence', theme: t.id, title: t.title, setting: t.setting,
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
