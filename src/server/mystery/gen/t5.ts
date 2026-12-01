// @ts-nocheck: vendored generator, checked by tools/test-procedural.ts instead
/** Template 5: Ledger Sum. Algebra over handled amounts: the shortage equals exactly one person's amount. */
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Fact, Model } from './core.ts';
import type { Item, Spec } from './assemble.ts';

type Theme = { id: string; title: string; setting: string; place: string; unit: string; thing: string; thingCap: string; roles: string[]; wit: string; witRole: string; grievances: string[]; fillers: Array<[string, string, string, string]> };
const THEMES: Theme[] = [
  { id: 'grain', title: 'Six Months of Short Weight', setting: 'The Granary Yard, a made-up grain depot with a weighing house', place: 'the weighing house', unit: 'sacks', thing: 'the grain count', thingCap: 'The grain count',
    roles: ['loader', 'weigher', 'cart boy', 'sack mender', 'yard sweeper'], wit: 'Auntie Li', witRole: 'Date seller', grievances: ['a broken scale arm', 'a late wage'],
    fillers: [['Scale weights', 'object', 'A set of brass weights.', 'Checked that morning against the guild standard. All true.'], ['Yard gate', 'scene', 'The main gate.', 'Opened and closed on time as always. No unusual traffic.'], ['Rain notice', 'letter', 'A note nailed to a post.', 'A warning about rain on the yard. Nothing to do with the count.'], ['Mule stall', 'scene', 'A stall by the wall.', 'Fed and quiet. Nothing missing.']] },
  { id: 'oil', title: 'The Lamp Oil That Ran Low', setting: 'The Oil Press Lane, a made-up lane of small presses', place: 'the oil store', unit: 'jars', thing: 'the jar tally', thingCap: 'The jar tally',
    roles: ['presser', 'jar washer', 'porter', 'tally keeper', 'delivery boy'], wit: 'Priya', witRole: 'Tea seller', grievances: ['a cracked jar', 'a shared cart'],
    fillers: [['Press stone', 'object', 'A heavy stone.', 'Clean and dry. It was not used that day.'], ['Store door', 'scene', 'The door to the oil store.', 'No damage. It opens with a normal key.'], ['Price slate', 'object', 'A slate by the lane.', 'The price of oil that week, unchanged.'], ['Lamp stand', 'object', 'A stand by the door.', 'Burned low and refilled. Nothing odd.']] },
  { id: 'cloth', title: 'The Short Bolts', setting: 'The Cloth Court, a made-up courtyard of fabric stalls', place: 'the cloth store', unit: 'bolts', thing: 'the bolt count', thingCap: 'The bolt count',
    roles: ['folder', 'cutter', 'carrier', 'ticket writer', 'door minder'], wit: 'Amara', witRole: 'Sweets seller', grievances: ['a torn corner', 'a shared table'],
    fillers: [['Measuring rod', 'object', 'A rod marked in hand-widths.', 'Straight and true. Checked against the guild rod.'], ['Fold table', 'scene', 'A long table.', 'Pins and thread only.'], ['Stall sign', 'object', 'A painted sign.', 'Freshly painted. Nothing to do with the count.'], ['Court well', 'scene', 'The well in the court.', 'Used by all. Nothing unusual.']] },
];

const key = (ids: string[]) => [...ids].sort().join(',');

export function build(rng: Rng): Spec | null {
  const t = rng.pick(THEMES); const names = rng.shuffle(NAMES); const roles = rng.shuffle(t.roles);
  const sus = Array.from({ length: 3 }, (_, i) => ({ id: `s${i}`, name: names[i], role: roles[i] }));
  const culprit = rng.pick(sus).id; const cs = sus.find((s) => s.id === culprit)!;
  const S = 3 + rng.int(6); const amt: Record<string, number> = {};
  for (const s of sus) { if (s.id === culprit) amt[s.id] = S; else { let v; do { v = 1 + rng.int(9); } while (v === S); amt[s.id] = v; } }
  const nm = (id: string) => sus.find((s) => s.id === id)!.name;
  const single = (s: string) => ({ f: { s, a: 'sum', v: String(amt[s]) } as Fact, txt: (ev: boolean) => (ev ? `The ${t.id === 'cloth' ? 'stall' : 'depot'} book shows ${nm(s)} handled ${amt[s]} ${t.unit} that day.` : `${nm(s)} handled ${amt[s]} ${t.unit} that day. I counted them myself.`), short: `${nm(s)} handled ${amt[s]} ${t.unit}.` });
  const pair = (a: string, b: string) => { const v = amt[a] + amt[b]; return { f: { s: key([a, b]), a: 'sum', v: String(v) } as Fact, txt: (ev: boolean) => (ev ? `A shared tally shows ${nm(a)} and ${nm(b)} handled ${v} ${t.unit} together.` : `${nm(a)} and ${nm(b)} worked as a pair and handled ${v} ${t.unit} together.`), short: `${nm(a)} and ${nm(b)} handled ${v} ${t.unit} together.` }; };
  const others = sus.filter((s) => s.id !== culprit); const partner = rng.pick(others);
  const facts = [single(culprit), pair(culprit, partner.id)]; // both needed for the two contradictions
  for (const o of others) if (rng.chance(0.7)) facts.push(single(o.id));
  for (const [a, b] of [[others[0].id, others[1].id], [culprit, others.find((x) => x.id !== partner.id)!.id]]) if (rng.chance(0.6)) facts.push(pair(a, b));
  const groups = groupFacts(rng, facts, 6);
  const items: Item[] = []; let evUsed = 0, witUsed = 0; const evCap = rng.int(2);
  const evTitles = ['Depot book page', 'Tally slip', 'Day sheet', 'Handling note'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.4));
    const text = g.map((x) => x.txt(useEv)).join(' '); const note = g.map((x) => x.short).join(' '); const id = `f${gi}`;
    if (useEv) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: evTitles[(gi + evUsed) % evTitles.length], kind: 'diary', glance: ['A page of figures.', 'A slip with numbers.', 'A sheet in rough writing.'][evUsed % 3], detail: text } }); }
    else if (witUsed < 4) { witUsed++; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['What did you see being handled?', 'Who worked together that day?', 'Do you remember any counts?', 'Anything else about the day\'s work?'][witUsed - 1], answer: text } }); }
  });
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title; while (seen.has(ti)) ti += ` ${k + 2}`; seen.add(ti); i.ev!.title = ti; });
  items.push({ id: 'short', kind: 'e', src: { ref: 'e:short', reliable: true, facts: [], cons: [{ a: 'short', allowed: [String(S)] }], claims: [], note: `${t.thingCap} came up short by ${S} ${t.unit}, which equals exactly what the responsible person handled.` },
    ev: { title: `${t.thingCap} at close`, kind: 'diary', glance: 'The final count, written at close.', detail: `${t.thingCap} came up short by ${S} ${t.unit}. The loss matches exactly the number of ${t.unit} that the responsible person handled that day. Nobody else's amount matches it.` } });
  // claims
  const claimSummaries: Record<string, string> = {}; const fillers: Item[] = [];
  for (const s of sus) {
    const isC = s.id === culprit; const lieV = (() => { let v; do { v = 1 + rng.int(9); } while (v === amt[s.id]); return v; })();
    const ref = `q:${s.id}-own`; const cv = isC ? lieV : amt[s.id];
    items.push({ id: `${s.id}-own`, kind: 'q', src: { ref, reliable: false, facts: [], cons: [], claims: [{ s: s.id, a: 'sum', v: String(cv) }], note: `${s.name}'s own count.` }, q: { characterId: s.id, text: `How many ${t.unit} did you handle?`, answer: `${cv} ${t.unit}. I wrote it down.` } });
    if (isC) claimSummaries[ref] = `${s.name} says they handled ${cv} ${t.unit}, but a reliable record shows ${amt[s.id]}.`;
    const pp = sus.filter((x) => x.id !== s.id); const o = pp[0].id === s.id ? pp[1] : pp[0];
    const pv = isC && o.id === partner.id ? amt[culprit] + amt[partner.id] + 1 + rng.int(2) : amt[s.id] + amt[o.id];
    const pref = `q:${s.id}-with-${o.id}`;
    if (!isC || o.id === partner.id) items.push({ id: `${s.id}-with-${o.id}`, kind: 'q', src: { ref: pref, reliable: false, facts: [], cons: [], claims: [{ s: key([s.id, o.id]), a: 'sum', v: String(pv) }], note: `${s.name}'s own figure for the pair.` }, q: { characterId: s.id, text: `How many did you and ${nm(o.id)} handle together?`, answer: `Together we handled ${pv} ${t.unit}.` } });
    if (isC && o.id === partner.id) claimSummaries[pref] = `${s.name} says they and ${nm(o.id)} handled ${pv} together, but a reliable record shows ${amt[culprit] + amt[partner.id]}.`;
    fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Any quarrels lately?', answer: `Some words about ${rng.pick(t.grievances)}. Nothing more.` } });
  }
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Handled ${t.unit} at ${t.place}.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness who watches the work.' }];
  const model: Model = { domain: 'sum', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    template: 'ledger-sum', theme: t.id, title: t.title, setting: t.setting,
    intro: `${t.thingCap} at ${t.place} came up short. One of three workers named below is responsible. ${characters.length} people can tell you something. You may ask {budget} questions in all, so choose with care. Evidence is free to inspect.`,
    characters, verdicts: sus.map((s) => ({ id: s.id, text: `${s.name}, the ${s.role}, took the missing ${t.unit}` })),
    reasons: { correct: 'The shortage equals exactly what one worker handled, the records fix everyone\'s amount, and that worker\'s own figures are contradicted.',
      wrong: ['They handled the most, so they had the most chance.', 'They handled the least, so nobody would notice.', 'They had a quarrel recently, so they had a motive.'] },
    items, fillers, model, claimSummaries, secrets: [String(S), `${S} ${t.unit}`],
    truth: `The shortage was ${S} ${t.unit}. ${cs.name} handled exactly ${S}, and gave false figures. ${others.map((o) => `${o.name} handled ${amt[o.id]}.`).join(' ')}`,
    explanation: `The shortage matches exactly one person's amount. Single records and shared tallies fix each worker's amount; adding and subtracting them shows who handled exactly the missing number. Handling the most or the least proves nothing, and a worker's own figures count only when the records agree.`,
    culpritName: cs.name,
  };
}
