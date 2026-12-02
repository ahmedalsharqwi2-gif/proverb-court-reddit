/** Template 9 (spec A): Backdated record. Also exports the shared two-attribute builder used by t10 (spec B). */
import type { Fact, Model } from './core.ts';
import { groupFacts, NAMES, Rng } from './core.ts';
import type { Item, Spec } from './assemble.ts';
import { KINDS, MOTIVES } from './t6.ts';

export type Attr = { a: string; good: string; bad: string; label: string; evGood: (n: string) => string; witGood: (n: string) => string; evBad: (n: string) => string; witBad: (n: string) => string; claimQ: string; claimLie: string; honestGood: string; honestBad: string; short: (n: string, good: boolean) => string };
export type DTheme = { id: string; title: string; setting: string; place: string; object: string; objectCap: string; roles: { culprit: string; inn: [string, string] }; wit: string; witRole: string; attrs: [Attr, Attr]; consTitle: string; consGlance: string; consDetail: string; consNote: string; intro: string; reasonCorrect: string; truth: (c: string) => string; explanation: string; verdict: (n: string, role: string) => string; fillers: Array<[string, string, string, string]>; secrets: string[] };

export function buildDual(rng: Rng, t: DTheme, template: string): (Spec & { meta: { motive: string } }) | null {
  const names = rng.shuffle(NAMES); const motives = rng.shuffle(MOTIVES);
  const innRoles = rng.shuffle([...t.roles.inn]);
  const sus = [{ id: 's0', name: names[0]!, role: t.roles.culprit }, { id: 's1', name: names[1]!, role: innRoles[0]! }, { id: 's2', name: names[2]!, role: innRoles[1]! }];
  const order = rng.shuffle([0, 1, 2]); const culprit = sus[order[0]!]!.id; const cs = sus[order[0]!]!;
  const inn = sus.filter((s) => s.id !== culprit);
  // inn[0] fails attr 0, inn[1] fails attr 1; each passes the other attribute
  const good = (s: string, k: number) => s === culprit || (k === 0 ? s !== inn[0]!.id : s !== inn[1]!.id);
  const facts: Array<{ f: Fact; txt: (ev: boolean) => string; short: string }> = [];
  for (const s of sus) for (const [k, A] of t.attrs.entries()) {
    const g = good(s.id, k);
    facts.push({ f: { s: s.id, a: A.a, v: g ? A.good : A.bad }, txt: (ev) => (g ? (ev ? A.evGood(s.name!) : A.witGood(s.name!)) : (ev ? A.evBad(s.name!) : A.witBad(s.name!))), short: A.short(s.name!, g) });
  }
  const keep = facts.filter((x) => x.f.s === culprit || rng.chance(0.85));
  const groups = groupFacts(rng, keep, 6);
  const items: Item[] = []; let evUsed = 0, witUsed = 0; const evCap = rng.int(2) + 1;
  const evTitles = ['Yard record', 'Posted notice', 'Signed slip', 'Day sheet', 'Counter note'];
  groups.forEach((g, gi) => {
    const useEv = evUsed < evCap && (witUsed >= 4 || rng.chance(0.4));
    const text = g.map((x) => x.txt(useEv)).join(' '); const note = g.map((x) => x.short).join(' '); const id = `f${gi}`;
    if (useEv) { evUsed++; items.push({ id, kind: 'e', src: { ref: `e:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, ev: { title: evTitles[(gi + evUsed) % evTitles.length]!, kind: rng.pick(KINDS), glance: ['A paper with a few lines.', 'A page set aside.', 'A small note on rough paper.'][evUsed % 3]!, detail: text } }); }
    else if (witUsed < 4) { witUsed++; items.push({ id, kind: 'q', src: { ref: `q:${id}`, reliable: true, facts: g.map((x) => x.f), cons: [], claims: [], note }, q: { characterId: 'wit', text: ['What did you see around here?', 'What do you know of the papers and the people?', 'Who was where, as far as you know?', 'Anything else you noticed?'][witUsed - 1]!, answer: text } }); }
  });
  const seen = new Set<string>(); items.filter((i) => i.kind === 'e').forEach((i, k) => { let ti = i.ev!.title; while (seen.has(ti)) ti += ` ${k + 2}`; seen.add(ti); i.ev!.title = ti; });
  items.push({ id: 'basis', kind: 'e', src: { ref: 'e:basis', reliable: true, facts: [], cons: t.attrs.map((A) => ({ a: A.a, allowed: [A.good] })), claims: [], note: t.consNote },
    ev: { title: t.consTitle, kind: rng.pick(KINDS), glance: t.consGlance, detail: t.consDetail } });
  const claimSummaries: Record<string, string> = {}; const fillers: Item[] = [];
  for (const s of sus) {
    for (const [k, A] of t.attrs.entries()) {
      const isLie = s.id === culprit; const g = good(s.id, k);
      const ans = isLie ? A.claimLie : g ? A.honestGood : A.honestBad;
      const claimV = isLie ? A.bad : g ? A.good : A.bad; const ref = `q:${s.id}-${A.a}`;
      items.push({ id: `${s.id}-${A.a}`, kind: 'q', src: { ref, reliable: false, facts: [], cons: [], claims: [{ s: s.id, a: A.a, v: claimV }], note: `${s.name}'s own answer about ${A.label}.` }, q: { characterId: s.id, text: A.claimQ, answer: ans } });
      if (isLie) claimSummaries[ref] = `${s.name} says "${A.claimLie}" but a reliable finding shows the opposite for ${A.label}.`;
    }
    fillers.push({ id: `${s.id}-gripe`, kind: 'q', src: { ref: `q:${s.id}-gripe`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, q: { characterId: s.id, text: 'Anything weighing on you lately?', answer: motives[Number(s.id.slice(1))]!.say } });
  }
  for (const [i, f] of t.fillers.entries()) fillers.push({ id: `fill${i}`, kind: 'e', src: { ref: `e:fill${i}`, reliable: true, facts: [], cons: [], claims: [], note: 'A side detail.' }, ev: { title: f[0], kind: f[1], glance: f[2], detail: f[3] } });
  const characters = [...sus.map((s) => ({ id: s.id, name: s.name, role: s.role, blurb: `Was involved with ${t.place} that day.` })), { id: 'wit', name: names[3]!, role: t.witRole, blurb: 'An independent witness nearby.' }];
  const model: Model = { domain: 'attr', suspects: sus.map((s) => s.id), culprit, srcs: [] };
  return {
    meta: { motive: motives[Number(culprit.slice(1))]!.id },
    template, theme: t.id, title: t.title, setting: t.setting,
    intro: `${t.intro} One of three people named below is responsible. ${characters.length} people can tell you something. You may ask {budget} questions in all, so choose with care. Evidence is free to inspect.`,
    characters, verdicts: sus.map((s) => ({ id: s.id, text: t.verdict(s.name, s.role) })),
    reasons: { correct: t.reasonCorrect, wrong: ['They had a reason to be unhappy, which is enough.', 'They spoke the least, so they must be hiding something.', 'They were closest to the place, so it must be them.'] },
    items, fillers, model, claimSummaries, secrets: t.secrets,
    truth: t.truth(cs.name), explanation: t.explanation, culpritName: cs.name,
  };
}

const THEMES: DTheme[] = [
  { id: 'barge', title: 'The Order Written After the Barge', setting: 'Reed Landing, a made-up river wharf', place: 'the wharf', object: 'the barge cargo', objectCap: 'The cargo',
    roles: { culprit: 'release clerk', inn: ['barge carrier', 'log keeper'] }, wit: 'Umm Walid', witRole: 'Reed seller',
    attrs: [
      { a: 'paper', good: 'late', bad: 'early', label: 'the date on the release order', evGood: (n) => `The release order written by ${n} is dated after the tide bell that rang when the barge left.`, witGood: (n) => `I saw ${n} writing the date on a release order after the barge had already gone.`, evBad: (n) => `Every paper of ${n} is dated before the tide bell that rang when the barge left.`, witBad: (n) => `${n}'s papers were all dated and stamped before the barge moved.`, claimQ: 'When did you date the release order?', claimLie: 'Before the barge left, as always.', honestGood: 'After the bell, I am afraid. I was told to write it late.', honestBad: 'Before the barge left. My papers are always in order.', short: (n, g) => (g ? `${n}'s paper was dated after the barge left.` : `${n}'s papers were dated before the barge left.`) },
      { a: 'link', good: 'slip', bad: 'none', label: 'a signed slip', evGood: (n) => `A slip signed by ${n} was found at the wharf, dated earlier than the release order.`, witGood: (n) => `I saw ${n} at the wharf signing a slip before any release order existed.`, evBad: (n) => `The wharf gate slate shows no slip and no visit by ${n} before the order was dated.`, witBad: (n) => `${n} only came to the wharf after the order was dated.`, claimQ: 'Were you at the wharf before the order was dated?', claimLie: 'No. I was never at the wharf that day.', honestGood: 'Yes, I was there early. I signed a slip for the load.', honestBad: 'No. I came after the order was dated.', short: (n, g) => (g ? `${n} signed a slip at the wharf early.` : `${n} did not visit the wharf early.`) },
    ],
    consTitle: 'The tide log and the order', consGlance: 'A log page and a paper side by side.', consDetail: 'The tide log fixes the hour the barge left. A lawful release must be dated before that hour. Whoever wrote the order dated it after, and had to be at the wharf earlier to move the cargo before there was any paper.', consNote: 'The cargo left before the order existed, so the writer dated it late and was at the wharf early.',
    intro: 'A barge cargo left the wharf and the release order for it turns up with a date that does not fit.', reasonCorrect: 'Their order is dated after the log hour, a slip links them to the wharf earlier, and both of their own answers are contradicted by reliable findings.',
    truth: (c) => `${c} moved the cargo first, then wrote the release order later and gave a false account of both.`, explanation: 'A fixed hour in the log and a date on the paper cannot both be true. The one whose paper is dated after the hour and who left a slip at the wharf earlier is the one who papered the removal afterward. Unhappiness or being near the place proves nothing.',
    verdict: (n, r) => `${n}, the ${r}, moved the cargo before the paper existed`, secrets: ['bell', 'tide', 'slip', 'dated'],
    fillers: [['Cargo manifest', 'receipt', 'A folded manifest.', 'The cargo is listed with the right weight at loading. Nothing about dates.'], ['Mooring post', 'scene', 'A post on the wharf.', 'Rope burns, old and new. Nothing that separates one person from another.'], ['Reed bundles', 'object', 'Bundles on the planks.', 'Tied and counted. None missing.'], ['Wharf lamp', 'object', 'A hanging lamp.', 'Filled and trimmed that morning.']] },
  { id: 'toll', title: 'The Toll Pass Dated Late', setting: 'Salt Gate Market, a made-up market with a toll post', place: 'the toll post', object: 'the toll goods', objectCap: 'The goods',
    roles: { culprit: 'toll scribe', inn: ['cart driver', 'ledger keeper'] }, wit: 'Hoda', witRole: 'Olive seller',
    attrs: [
      { a: 'paper', good: 'late', bad: 'early', label: 'the date on the toll pass', evGood: (n) => `The toll pass written by ${n} carries a date after the noon call that rang when the goods passed.`, witGood: (n) => `I watched ${n} date a toll pass after the goods had already passed the post.`, evBad: (n) => `All the passes of ${n} are dated before the noon call that rang when the goods passed.`, witBad: (n) => `${n}'s passes were always dated and stamped before the goods moved.`, claimQ: 'When did you date the toll pass?', claimLie: 'Before the goods passed, as always.', honestGood: 'After the noon call. I was told to write it late.', honestBad: 'Before the goods passed. My passes are in order.', short: (n, g) => (g ? `${n}'s pass was dated after the goods passed.` : `${n}'s passes were dated before the goods passed.`) },
      { a: 'link', good: 'slip', bad: 'none', label: 'a signed slip', evGood: (n) => `A slip signed by ${n} was found at the toll post, dated earlier than the pass.`, witGood: (n) => `I saw ${n} at the toll post signing a slip before the pass was written.`, evBad: (n) => `The post gate slate shows no slip and no visit by ${n} before the pass was dated.`, witBad: (n) => `${n} only came to the toll post after the pass was dated.`, claimQ: 'Were you at the toll post before the pass was dated?', claimLie: 'No. I never went near the post that morning.', honestGood: 'Yes, I was there early. I signed a slip for the load.', honestBad: 'No. I came after the pass was dated.', short: (n, g) => (g ? `${n} signed a slip at the post early.` : `${n} did not visit the post early.`) },
    ],
    consTitle: 'The noon call log and the pass', consGlance: 'A call log beside a stamped paper.', consDetail: 'The noon call log fixes the hour the goods passed. A lawful pass must be dated before it. Whoever wrote this pass dated it after, and had to be at the post early to let the goods through before there was any paper.', consNote: 'The goods passed before the pass existed, so the writer dated it late and was at the post early.',
    intro: 'Goods passed the toll post and the pass for them carries a date that does not fit.', reasonCorrect: 'Their pass is dated after the logged hour, a slip links them to the post earlier, and both of their own answers are contradicted by reliable findings.',
    truth: (c) => `${c} let the goods through first, then wrote the pass later and gave a false account of both.`, explanation: 'A fixed hour in the log and a date on the paper cannot both be true. The one whose pass is dated after the hour and who left a slip at the post earlier papered the removal afterward. Resentment or closeness to the post proves nothing.',
    verdict: (n, r) => `${n}, the ${r}, let the goods through before the paper existed`, secrets: ['noon', 'slip', 'dated'],
    fillers: [['Toll tariff', 'letter', 'A board of rates.', 'The usual rates. Nothing out of place.'], ['Post barrier', 'object', 'A wooden bar.', 'Raised and lowered all day. Nothing special.'], ['Scales stone', 'object', 'A stone weight.', 'Checked and true.'], ['Cart ruts', 'scene', 'Ruts in the dirt.', 'Many carts, many days. Nothing useful.']] },
  { id: 'granary', title: 'The Granary Withdrawal Slip', setting: 'The Granary Row, a made-up row of grain stores', place: 'the granary', object: 'the withdrawn sacks', objectCap: 'The sacks',
    roles: { culprit: 'withdrawal clerk', inn: ['porter', 'store keeper'] }, wit: 'Mona', witRole: 'Bread seller',
    attrs: [
      { a: 'paper', good: 'late', bad: 'early', label: 'the date on the withdrawal slip', evGood: (n) => `The withdrawal slip written by ${n} carries a date after the sunrise call that rang when the sacks left.`, witGood: (n) => `I saw ${n} date a withdrawal slip after the sacks had already left.`, evBad: (n) => `Every slip of ${n} is dated before the sunrise call that rang when the sacks left.`, witBad: (n) => `${n}'s slips were always dated before the sacks moved.`, claimQ: 'When did you date the withdrawal slip?', claimLie: 'Before the sacks left, as always.', honestGood: 'After sunrise. I was told to write it late.', honestBad: 'Before the sacks left. My slips are in order.', short: (n, g) => (g ? `${n}'s slip was dated after the sacks left.` : `${n}'s slips were dated before the sacks left.`) },
      { a: 'link', good: 'note', bad: 'none', label: 'a signed note', evGood: (n) => `A note signed by ${n} was found in the granary, dated earlier than the slip.`, witGood: (n) => `I saw ${n} in the granary signing a note before the slip was written.`, evBad: (n) => `The granary door slate shows no note and no visit by ${n} before the slip was dated.`, witBad: (n) => `${n} only came to the granary after the slip was dated.`, claimQ: 'Were you in the granary before the slip was dated?', claimLie: 'No. I never went in that morning.', honestGood: 'Yes, I was there early. I signed a note for the load.', honestBad: 'No. I came after the slip was dated.', short: (n, g) => (g ? `${n} signed a note in the granary early.` : `${n} did not visit the granary early.`) },
    ],
    consTitle: 'The sunrise log and the slip', consGlance: 'A log page beside a slip.', consDetail: 'The sunrise log fixes the hour the sacks left. A lawful withdrawal must be dated before it. Whoever wrote this slip dated it after, and had to be in the granary early to move the sacks before there was any paper.', consNote: 'The sacks left before the slip existed, so the writer dated it late and was in the granary early.',
    intro: 'Sacks left the granary and the withdrawal slip for them carries a date that does not fit.', reasonCorrect: 'Their slip is dated after the logged hour, a note links them to the granary earlier, and both of their own answers are contradicted by reliable findings.',
    truth: (c) => `${c} moved the sacks first, then wrote the slip later and gave a false account of both.`, explanation: 'A fixed hour in the log and a date on the paper cannot both be true. The one whose slip is dated after the hour and who left a note in the granary earlier papered the removal afterward. A grudge or being near the door proves nothing.',
    verdict: (n, r) => `${n}, the ${r}, moved the sacks before the paper existed`, secrets: ['sunrise', 'note', 'dated'],
    fillers: [['Grain tally', 'diary', 'A tally of sacks.', 'Counts at the weekly check. All match.'], ['Granary door', 'object', 'A heavy door.', 'Opens with a normal key. No damage.'], ['Sack stack', 'scene', 'Stacked sacks.', 'Neat rows. Nothing disturbed.'], ['Rain gutter', 'object', 'A gutter by the wall.', 'Dry and clear.']] },
];

export function build(rng: Rng) { return buildDual(rng, rng.pick(THEMES), 'backdated-record'); }
