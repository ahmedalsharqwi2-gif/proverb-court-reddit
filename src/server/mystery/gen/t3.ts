// @ts-nocheck: vendored generator, strictness checked by tools/test-procedural.ts instead
/** Template 3: Trace Match. The wrongdoing left three physical traits. Exactly one suspect works with all three. */
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Fact, Model } from './core.ts';
import type { Item, Spec } from './assemble.ts';

type Trait = { a: string; label: string; noun: string; values: string[] };
type Theme = { id: string; title: string; setting: string; what: string; whatCap: string; verb: string; traits: Trait[]; roles: string[]; wit: string; witRole: string; grievances: string[]; fillers: Array<[string, string, string, string]>; place: string; sweep: string };
const THEMES: Theme[] = [
  { id: 'letter', title: 'The Forged Letter', setting: 'The Scribes\' Court, a made-up courtyard of letter writers', what: 'a forged letter of credit', whatCap: 'The forged letter', verb: 'forged the letter', place: 'the court', sweep: 'The letter',
    traits: [{ a: 'ink', label: 'ink', noun: 'ink', values: ['blue', 'black', 'green', 'brown'] }, { a: 'paper', label: 'paper', noun: 'paper', values: ['cotton', 'reed', 'linen', 'rag'] }, { a: 'seal', label: 'seal wax', noun: 'seal wax', values: ['red', 'green', 'black', 'yellow'] }],
    roles: ['copyist', 'ink maker', 'paper seller', 'seal cutter', 'courier'], wit: 'Umm Nabil', witRole: 'Tea seller', grievances: ['a late payment', 'a smudged page'],
    fillers: [['Court register', 'diary', 'A register of letters.', 'Letters written this month. The names and dates are all in order.'], ['Reed pen tray', 'object', 'A tray of pens.', 'Counted and clean. Used by everyone.'], ['Waste basket', 'scene', 'A basket of scraps.', 'Torn drafts of many days. Nothing that matters here.'], ['Door slate', 'object', 'A slate by the entry.', 'A list of clients. All present and accounted for.']] },
  { id: 'sacks', title: 'The Tampered Sacks', setting: 'The Grain Quay, a made-up river dock with a row of storehouses', what: 'the tampered grain sacks', whatCap: 'The sacks', verb: 'tampered with the sacks', place: 'the storehouse', sweep: 'The sacks',
    traits: [{ a: 'thread', label: 'stitching thread', noun: 'thread', values: ['red', 'blue', 'undyed', 'black'] }, { a: 'knot', label: 'knot', noun: 'knots', values: ['square', 'looped', 'double', 'slip'] }, { a: 'mark', label: 'chalk mark', noun: 'chalk', values: ['white', 'yellow', 'pink', 'green'] }],
    roles: ['sack mender', 'scale keeper', 'porter', 'ledger clerk', 'cart driver'], wit: 'Hoda', witRole: 'Bread seller', grievances: ['a short weight', 'a delayed barge'],
    fillers: [['Weight book', 'diary', 'A weight book.', 'Weights from the week. They match the barge manifests.'], ['Loading ramp', 'scene', 'A wooden ramp.', 'Worn smooth. Many boots, no new marks.'], ['Rope coil', 'object', 'A coil of rope.', 'Old and dry. Used by all the porters.'], ['Barge manifest', 'receipt', 'A folded manifest.', 'Barge arrivals for the week. All on time.']] },
  { id: 'tickets', title: 'The Counterfeit Tickets', setting: 'The Lamp Theatre, a made-up neighborhood theatre with a ticket booth', what: 'a batch of counterfeit tickets', whatCap: 'The tickets', verb: 'printed the tickets', place: 'the theatre', sweep: 'The tickets',
    traits: [{ a: 'stamp', label: 'stamp ink', noun: 'stamp ink', values: ['purple', 'black', 'blue', 'red'] }, { a: 'card', label: 'card stock', noun: 'card', values: ['grey', 'cream', 'yellow', 'white'] }, { a: 'edge', label: 'edge cut', noun: 'cut edges', values: ['straight', 'wavy', 'zigzag', 'rounded'] }],
    roles: ['booth clerk', 'poster painter', 'usher', 'stage hand', 'lamp keeper'], wit: 'Salma', witRole: 'Sweets seller', grievances: ['a seat dispute', 'a late wage'],
    fillers: [['Booth cash book', 'diary', 'A cash book.', 'Sales for the week. Cash and tickets sold match on the honest days.'], ['Stage curtain', 'object', 'A curtain rail.', 'Dusty and untouched.'], ['Poster board', 'object', 'A noticeboard.', 'Upcoming plays pinned in order.'], ['Seat chart', 'map', 'A chart of the seats.', 'The seat numbers. No marks on it.']] },
];

export function build(rng: Rng): Spec | null {
  const t = rng.pick(THEMES); const names = rng.shuffle(NAMES); const roles = rng.shuffle(t.roles);
  const sus = Array.from({ length: 3 }, (_, i) => ({ id: `s${i}`, name: names[i], role: roles[i] }));
  const culprit = rng.pick(sus).id; const cs = sus.find((s) => s.id === culprit)!;
  // the traits found at the scene
  const target: Record<string, string> = {}; for (const tr of t.traits) target[tr.a] = rng.pick(tr.values);
  const other = (tr: Trait) => rng.pick(tr.values.filter((v) => v !== target[tr.a]));
  const traitOf: Record<string, Record<string, string>> = {}; // suspect -> trait -> value
  const failTrait: Record<string, string> = {};
  const innocents = sus.filter((s) => s.id !== culprit);
  const traitsShuf = rng.shuffle(t.traits);
  for (const s of sus) traitOf[s.id] = {};
  for (const tr of t.traits) traitOf[culprit][tr.a] = target[tr.a];
  innocents.forEach((s, i) => { failTrait[s.id] = traitsShuf[i % traitsShuf.length].a; for (const tr of t.traits) traitOf[s.id][tr.a] = tr.a === failTrait[s.id] ? other(tr) : (rng.chance(0.6) ? target[tr.a] : other(tr)); });
  const factTxt = (s: typeof sus[0], tr: Trait, v: string, ev: boolean) => ev ? `The workroom stock list of ${s.name} shows ${v} ${tr.noun}.` : `I supply ${s.name} with ${tr.noun}. It is always ${v}.`;
  const factShort = (s: typeof sus[0], tr: Trait, v: string) => `${s.name} works with ${v} ${tr.noun}.`;
  const facts: Array<{ f: Fact; txt: (ev: boolean) => string; short: string }> = [];
  const nCulpritFacts = 2 + rng.int(2);
  const culpTraits = rng.shuffle(t.traits).slice(0, nCulpritFacts);
  for (const tr of culpTraits) facts.push({ f: { s: culprit, a: tr.a, v: target[tr.a] }, txt: (ev) => factTxt(cs, tr, target[tr.a], ev), short: factShort(cs, tr, target[tr.a]) });
  for (const s of innocents) for (const tr of t.traits) { const must = tr.a === failTrait[s.id]; if (must || rng.chance(0.35)) facts.push({ f: { s: s.id, a: tr.a, v: traitOf[s.id][tr.a] }, txt: (ev) => factTxt(s, tr, traitOf[s.id][tr.a], ev), short: factShort(s, tr, traitOf[s.id][tr.a]) }); }
  const groups = groupFacts(rng, facts, 6);
  const items: Item[] = []; let evUsed = 0, witUsed = 0; const evCap = 1 + rng.int(2);
  const evTitles = ['Stock list', 'Workroom note', 'Supplier slip', 'Purchase record', 'Inventory page'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.5));
    const text = g.map((x) => x.txt(useEv)).join(' '); const note = g.map((x) => x.short).join(' '); const id = `f${gi}`;
    if (useEv) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: `${evTitles[(gi + evUsed) % evTitles.length]}`, kind: 'receipt', glance: ['A folded list.', 'A page of notes.', 'A strip of paper.', 'A page from a book.'][evUsed % 4], detail: text } }); }
    else if (witUsed < 4) { witUsed++; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['What do you supply around here?', 'Who buys from you?', 'What do you know about their materials?', 'Anything else about the regulars?'][witUsed - 1], answer: text } }); }
  });
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title; while (seen.has(ti)) ti += ` ${k + 2}`; seen.add(ti); i.ev!.title = ti; });
  const parts = t.traits.map((tr) => `${target[tr.a]} ${tr.noun}`);
  items.push({ id: 'trace', kind: 'e', src: { ref: 'e:trace', reliable: true, facts: [], cons: t.traits.map((tr) => ({ a: tr.a, allowed: [target[tr.a]] })), claims: [], note: `${t.whatCap} shows ${parts.join(', ')}.` },
    ev: { title: `${t.whatCap} itself`, kind: 'object', glance: 'The item, laid out on a table.', detail: `Examined closely. It shows ${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}. Whoever ${t.verb} used all of these together.` } });
  const claimSummaries: Record<string, string> = {}; const fillers: Item[] = [];
  const cl = culpTraits.slice(0, 2);
  for (const s of sus) {
    const isC = s.id === culprit;
    for (const tr of t.traits) {
      const lieOn = isC && cl.some((x) => x.a === tr.a);
      const claimV = lieOn ? other(tr) : traitOf[s.id][tr.a];
      // keep only two claim questions per suspect to hold the pool size: culprit's two lie traits; others: first two traits
      const keep = isC ? lieOn : t.traits.indexOf(tr) < 2;
      if (!keep) continue;
      const ref = `q:${s.id}-${tr.a}`;
      items.push({ id: `${s.id}-${tr.a}`, kind: 'q', src: { ref, reliable: false, facts: [], cons: [], claims: [{ s: s.id, a: tr.a, v: claimV }], note: `${s.name}'s own answer about ${tr.label}.` }, q: { characterId: s.id, text: `What ${tr.label} do you use?`, answer: `${claimV[0].toUpperCase() + claimV.slice(1)} ${tr.noun}, always. Ask anyone.` } });
      if (lieOn) claimSummaries[ref] = `${s.name} says they use ${claimV} ${tr.noun}, but a reliable record shows ${traitOf[s.id][tr.a]}.`;
    }
    fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Any quarrels lately?', answer: `Some words over ${rng.pick(t.grievances)}. It is forgotten.` } });
  }
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Works at ${t.place}.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness who supplies several of the workrooms.' }];
  const model: Model = { domain: 'attr', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    template: 'trace-match', theme: t.id, title: t.title, setting: t.setting,
    intro: `${t.whatCap} has turned up at ${t.place}. One of three people named below ${t.verb}. ${characters.length} people can tell you something. You may ask {budget} questions in all, so choose with care. Evidence is free to inspect.`,
    characters, verdicts: sus.map((s) => ({ id: s.id, text: `${s.name}, the ${s.role}, ${t.verb}` })),
    reasons: { correct: 'Only one person works with every material found, and their own account of their materials is contradicted by independent records.',
      wrong: ['They matched one of the materials, which is enough.', 'They had a quarrel recently, so they had a motive.', 'They were the most nervous when questioned.'] },
    items, fillers, model, claimSummaries, secrets: Object.values(target),
    truth: `${cs.name} works with ${parts.join(', ')}, exactly what the evidence shows, and gave false answers about it. ${innocents.map((s) => { const tr = t.traits.find((x) => x.a === failTrait[s.id])!; return `${s.name} uses ${traitOf[s.id][tr.a]} ${tr.noun}, not ${target[tr.a]}.`; }).join(' ')}`,
    explanation: `The evidence fixes three traits that must all match. Each innocent fails at least one. Matching one or two traits proves nothing, and what people say about their own materials counts only when independent records agree.`,
    culpritName: cs.name,
  };
}
