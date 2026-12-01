// @ts-nocheck: vendored generator, strictness checked by tools/test-procedural.ts instead
/** Template 2: Timeline Window. The loss happened inside a time window at the scene. Travel times decide who could have been there. */
import { fmtTime, groupFacts, NAMES, Rng } from './core.ts';
import type { Fact, Model } from './core.ts';
import type { Item, Spec } from './assemble.ts';

type Theme = { id: string; title: string; setting: string; scene: string; object: string; objectCap: string; marker: string; places: Array<{ n: string; mins: number }>; roles: string[]; wit: string; witRole: string; grievances: string[]; fillers: Array<[string, string, string, string]>; lastSeen: string; foundGone: string };
const THEMES: Theme[] = [
  { id: 'bakery', title: 'The Cold Ovens', setting: 'The Lantern Quarter, a made-up district of bakeries and workshops', scene: 'the bakery', object: 'the tray of festival sweets', objectCap: 'The tray', marker: 'oven bell',
    lastSeen: 'The baker set the tray on the cooling shelf and the oven bell rang', foundGone: 'the shelf was found empty when the first customer knocked',
    places: [{ n: 'the fountain square', mins: 6 }, { n: 'the mill gate', mins: 35 }, { n: 'the spice lane', mins: 40 }, { n: 'the river steps', mins: 50 }, { n: 'the mosque courtyard steps', mins: 8 }],
    roles: ['delivery boy', 'flour carrier', 'neighbor\'s cook', 'lamp trimmer', 'cart man'], wit: 'Umm Fathy', witRole: 'Milk seller', grievances: ['an unpaid flour bill', 'a blocked doorway'],
    fillers: [['Oven record', 'diary', 'A soot-stained notebook.', 'Baking times for the week. Nothing out of pattern.'], ['Cooling shelf', 'scene', 'The shelf by the window.', 'Crumbs and a faint ring where the tray sat. No other marks.'], ['Flour sacks', 'object', 'Sacks stacked by the wall.', 'Counted twice. None missing.'], ['Customer slate', 'object', 'A slate by the counter.', 'Orders for the festival, all collected earlier in the day.']] },
  { id: 'lamp', title: 'The Dark Harbor Lamp', setting: 'Harbor Row, a made-up fishing harbor with a small signal station', scene: 'the signal station', object: 'the brass signal lamp', objectCap: 'The lamp', marker: 'harbor bell',
    lastSeen: 'The keeper trimmed the lamp and the harbor bell struck', foundGone: 'the lamp stand was found bare when the keeper climbed the stairs',
    places: [{ n: 'the fish market', mins: 7 }, { n: 'the far jetty', mins: 38 }, { n: 'the salt sheds', mins: 45 }, { n: 'the boatyard', mins: 33 }, { n: 'the harbor steps', mins: 5 }],
    roles: ['net mender', 'ice carrier', 'boat painter', 'rope seller', 'harbor sweeper'], wit: 'Hoda', witRole: 'Tea seller', grievances: ['a docking fee', 'a tangled net'],
    fillers: [['Keeper\'s log', 'diary', 'A weathered log.', 'Tides and weather for the week. Entries are neat and regular.'], ['Lamp oil can', 'object', 'A battered can.', 'Half full. No spill marks.'], ['Stair rail', 'scene', 'The stairs to the lamp room.', 'Old wear only.'], ['Tide chart', 'map', 'A chart pinned up.', 'Tide times for the month. Not marked in any way.']] },
  { id: 'scribe', title: 'The Sealed Petition', setting: 'The Scribes\' Court, a made-up courtyard of letter writers', scene: 'the scribe\'s desk', object: 'the sealed petition', objectCap: 'The petition', marker: 'courtyard bell',
    lastSeen: 'The scribe laid the sealed petition on the desk and the courtyard bell rang', foundGone: 'the desk was found bare when the scribe came back',
    places: [{ n: 'the ink seller\'s stall', mins: 6 }, { n: 'the east gate', mins: 36 }, { n: 'the paper mill', mins: 44 }, { n: 'the water house', mins: 34 }, { n: 'the courtyard well', mins: 5 }],
    roles: ['ink boy', 'paper carrier', 'junior copyist', 'tea runner', 'door keeper'], wit: 'Mona', witRole: 'Date seller', grievances: ['a late fee', 'a smudged page'],
    fillers: [['Ink ledger', 'diary', 'A ledger of ink orders.', 'Orders for the month. All delivered on time.'], ['Pen tray', 'object', 'A tray of reed pens.', 'Counted. All present.'], ['Desk top', 'scene', 'A worn desk.', 'Ink rings of many weeks. Nothing new.'], ['Bell rope', 'object', 'A rope by the door.', 'Frayed and old.']] },
];

export function build(rng: Rng): Spec | null {
  const t = rng.pick(THEMES);
  const names = rng.shuffle(NAMES); const roles = rng.shuffle(t.roles);
  const sus = Array.from({ length: 3 }, (_, i) => ({ id: `s${i}`, name: names[i], role: roles[i] }));
  const culprit = rng.pick(sus).id; const cs = sus.find((s) => s.id === culprit)!;
  const near = t.places.filter((p) => p.mins <= 10), far = t.places.filter((p) => p.mins >= 30);
  // travel table: scene to each place is given; place to place uses a rule: near-near 3..8, near-far=scene far + small, far-far = 20..45
  const trav: Record<string, Record<string, number>> = { SCENE: {} };
  t.places.forEach((p) => { trav.SCENE[p.n] = p.mins; trav[p.n] = { SCENE: p.mins }; });
  for (const a of t.places) for (const b of t.places) if (a.n < b.n) { const d = a.mins <= 10 && b.mins <= 10 ? 4 + rng.int(5) : Math.max(15, Math.abs(a.mins - b.mins) + 5 + rng.int(8)); trav[a.n][b.n] = d; trav[b.n] = { ...(trav[b.n] ?? {}), [a.n]: d }; }
  const w0 = 4 * 60 + 5 * rng.int(10), w1 = w0 + 30; // window 30 min, dawn hours
  const sight = (place: string, t_: number): Fact['v'] => `${place}@${t_}`;
  const facts: Array<{ f: Fact; txt: (ev: boolean) => string; short: string }> = [];
  const mkSight = (s: typeof sus[0], place: string, tm: number) => ({ f: { s: s.id, a: 'seen', v: sight(place, tm) }, txt: (ev: boolean) => (ev ? `The ${t.id === 'lamp' ? 'harbor' : 'night'} gate book notes ${s.name} at ${place} at ${fmtTime(tm)}.` : `I saw ${s.name} at ${place} at ${fmtTime(tm)}.`), short: `${s.name} was at ${place} at ${fmtTime(tm)}.` });
  // culprit: two sightings near the scene around the window
  const n1 = rng.pick(near), n2 = rng.pick(near.filter((n) => n.n !== n1.n).concat(near));
  const cT1 = w0 + 5 + rng.int(10), cT2 = w1 - 3 - rng.int(8);
  facts.push(mkSight(cs, n1.n, cT1), mkSight(cs, n2.n, cT2));
  for (const s of sus.filter((x) => x.id !== culprit)) {
    const f1 = rng.pick(far); const tm = w0 + 10 + rng.int(10);
    facts.push(mkSight(s, f1.n, tm)); // refuter: inside the window, far from the scene
    if (rng.chance(0.6)) { const fx = rng.pick(far); facts.push(mkSight(s, fx.n, w0 - (fx.mins - 5) )); } // decoy: reachable, proves nothing
  }
  const groups = groupFacts(rng, facts, 6);
  const items: Item[] = []; let evUsed = 0, witUsed = 0; const evCap = 1 + rng.int(2);
  const evTitles = ['Gate book page', 'Night tally', 'Watch note', 'Visitor slip', 'Market ticket', 'Stall record'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.5));
    const text = g.map((x) => x.txt(useEv)).join(' '); const note = g.map((x) => x.short).join(' '); const id = `f${gi}`;
    if (useEv) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: `${evTitles[(gi + evUsed) % evTitles.length]}`, kind: 'letter', glance: ['A page with times written down.', 'A slip with a few lines.', 'A ticket stub.', 'A note on rough paper.'][evUsed % 4], detail: text } }); }
    else if (witUsed < 4) { witUsed++; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['What did you notice that morning?', 'Who did you see on your rounds?', 'Do you remember anyone out early?', 'Anything else about the people here?'][witUsed - 1], answer: text } }); }
  });
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title; while (seen.has(ti)) ti += ` ${k + 2}`; seen.add(ti); i.ev!.title = ti; });
  items.push({ id: 'window', kind: 'e', src: { ref: 'e:window', reliable: true, facts: [], cons: [{ a: 'window', allowed: ['SCENE', String(w0), String(w1)] }], claims: [], note: `${t.objectCap} was taken between ${fmtTime(w0)} and ${fmtTime(w1)} at the scene.` },
    ev: { title: `The ${t.marker} and the empty place`, kind: 'scene', glance: 'A bell and a bare spot.', detail: `${t.lastSeen} at ${fmtTime(w0)}. ${t.foundGone[0].toUpperCase() + t.foundGone.slice(1)} at ${fmtTime(w1)}. So ${t.object} was taken at ${t.scene} sometime between ${fmtTime(w0)} and ${fmtTime(w1)}. Walking times from ${t.scene} are known: ${t.places.map((p) => `${p.n} is ${p.mins} minutes away`).join('; ')}.` } });
  // culprit claims: placed far from the scene at a time that clashes with the reliable sightings
  const claimSummaries: Record<string, string> = {}; const fillers: Item[] = [];
  const farAlibi = (i: number) => rng.pick(far);
  for (const s of sus) {
    const isC = s.id === culprit;
    const fa = rng.pick(far), fb = rng.pick(far);
    // culprit alibi 1 clashes with sighting 1 (same minute), alibi 2 clashes with sighting 2
    const ra = `q:${s.id}-a`, rb = `q:${s.id}-b`;
    const ca = isC ? { s: s.id, a: 'seen', v: sight(fa.n, cT1 + 2) } : null;
    const cb = isC ? { s: s.id, a: 'seen', v: sight(fb.n, cT2 + 1) } : null;
    const honest = (k: number) => { const own = facts.filter((x) => x.f.s === s.id)[k]; return own ? own.f : { s: s.id, a: 'seen', v: sight(fa.n, w0 - 90) }; };
    const fx = (f: Fact) => { const p = f.v.split('@'); return `${p[0]} at ${fmtTime(Number(p[1]))}`; };
    const ha = honest(0), hb = honest(1);
    items.push({ id: `${s.id}-a`, kind: 'q', src: { ref: ra, reliable: false, facts: [], cons: [], claims: [ca ?? ha], note: `${s.name}'s own account of the morning.` }, q: { characterId: s.id, text: 'Where were you when the bell rang?', answer: `I was at ${fx(ca ?? ha)}. I did not go near ${t.scene}.` } });
    items.push({ id: `${s.id}-b`, kind: 'q', src: { ref: rb, reliable: false, facts: [], cons: [], claims: [cb ?? hb], note: `${s.name}'s own account of the next hour.` }, q: { characterId: s.id, text: 'And at another point that morning?', answer: `Another time I was at ${fx(cb ?? hb)}. Ask anyone who passed.` } });
    if (isC) { claimSummaries[ra] = `${cs.name} says they were far from ${t.scene} at ${fmtTime(cT1 + 2)}, but a reliable record puts them next to it at ${fmtTime(cT1)}, closer than the walk allows.`; claimSummaries[rb] = `${cs.name} says they were far away at ${fmtTime(cT2 + 1)}, but a reliable record puts them next to the scene at ${fmtTime(cT2)}.`; }
    fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Any quarrels lately?', answer: `We had a disagreement about ${rng.pick(t.grievances)}. Nothing that matters now.` } });
  }
  void farAlibi;
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Was around ${t.scene} that morning.` })), { id: 'wit', name: t.wit, role: t.witRole, blurb: 'An independent witness who moves about the area at dawn.' }];
  const model: Model = { domain: 'time', suspects: sus.map((s) => s.id), culprit, srcs: [], travel: trav, scene: 'SCENE' };
  // normalise travel: scene key is 'SCENE' internally but window.allowed[0] is 'SCENE'
  return {
    template: 'timeline-window', theme: t.id, title: t.title, setting: t.setting,
    intro: `${t.objectCap} vanished from ${t.scene} within a short window of time. One of three people named below is responsible. ${characters.length} people can tell you something. You may ask {budget} questions in all, so choose with care. Evidence is free to inspect.`,
    characters, verdicts: sus.map((s) => ({ id: s.id, text: `${s.name}, the ${s.role}, took ${t.object}` })),
    reasons: { correct: 'Only they could have reached the scene inside the window, and their own account of the morning is contradicted by independent records.',
      wrong: ['They were seen near the area earlier, which is enough.', 'They had a quarrel recently, so they had a motive.', 'They gave the shortest answers, so they have something to hide.'] },
    items, fillers, model, claimSummaries, secrets: [String(w0), fmtTime(w0)],
    truth: `${cs.name} was beside ${t.scene} at ${fmtTime(cT1)} and again at ${fmtTime(cT2)}, inside the window of ${fmtTime(w0)} to ${fmtTime(w1)}, and then gave false times and places. The others were seen too far away to cover the walk.`,
    explanation: `The window sets when it happened. Walking times set who could reach the scene in that window. Only one person was near enough, and their own account fails against independent records. Being seen nearby earlier or having a quarrel proves nothing by itself.`,
    culpritName: cs.name,
  };
}
