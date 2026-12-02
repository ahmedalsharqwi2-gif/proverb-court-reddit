/**
 * V3 puzzles (scale, inn floor plan, courtroom confrontation). Pure TypeScript, no DOM.
 * Keys live in src/server/mystery/puzzles-v3/*.json (server only). The client only ever sees publicSpec(key).
 * Answer payloads are plain JSON of the player's choices. They never carry a "solved" flag.
 */
export type Finding = { title: string; glance: string; detail: string };
export type CheckResult = { correct: boolean; message?: string; detail?: unknown };

export type ScaleKey = {
  kind: 'scale'; id: string; intro: string; answer: string; finding: Finding;
  items: Array<{ id: string; side: 'stall' | 'ref'; stamp: number; mass: number }>;
};
export type InnKey = {
  kind: 'inn'; id: string; intro: string; finding: Finding;
  canOpenRoom6At7thBell: Record<string, boolean>;
  people: Array<{ id: string; name: string }>;
  records: Array<{ id: string; evidence: string; bell: number; bellTo?: number; place: string; who: string | null; text: string }>;
};
export type ConfrontKey = {
  kind: 'confront'; id: string; intro: string; finding: Finding; witnessId: string; witnessName: string; holdLine: string;
  statements: Array<{ id: string; witness: string; text: string; answer: string }>;
  evidenceList: Array<{ id: string; title: string; glance: string }>;
  cracks: Array<{ id: string; statement: string; evidence: string; deflect: string; deflectLine: string; summary: string }>;
  partial: Array<{ statement: string; evidence: string; reply: string; line: string }>;
};
export type PuzzleKey = ScaleKey | InnKey | ConfrontKey;

export type ScalePublic = { kind: 'scale'; id: string; intro: string; items: Array<{ id: string; side: 'stall' | 'ref'; stamp: number }> };
export type InnPublic = {
  kind: 'inn'; id: string; intro: string; people: InnKey['people'];
  rooms: Array<{ id: string; name: string }>; bells: number[];
  records: Array<{ id: string; bell: number; bellTo?: number; place: string; who: string | null; text: string }>;
};
export type ConfrontPublic = {
  kind: 'confront'; id: string; intro: string; witnessName: string;
  statements: Array<{ id: string; text: string; answer: string }>;
  evidence: Array<{ id: string; title: string; glance: string }>;
};
export type PuzzlePublic = ScalePublic | InnPublic | ConfrontPublic;

const ROOMS = [{ id: 'room6', name: 'Room 6' }, { id: 'room7', name: 'Room 7' }, { id: 'common', name: 'Common table' }, { id: 'keybox', name: 'Key box' }];

export function publicSpec(key: PuzzleKey): PuzzlePublic {
  if (key.kind === 'scale') return { kind: 'scale', id: key.id, intro: key.intro, items: key.items.map((i) => ({ id: i.id, side: i.side, stamp: i.stamp })) };
  if (key.kind === 'inn') {
    const bells = [...new Set(key.records.flatMap((r) => [r.bell, ...(r.bellTo ? [r.bellTo] : [])]))].sort((a, b) => a - b);
    return {
      kind: 'inn', id: key.id, intro: key.intro, people: key.people.map((p) => ({ ...p })), rooms: ROOMS.map((r) => ({ ...r })), bells,
      records: key.records.map((r) => ({ id: r.id, bell: r.bell, ...(r.bellTo ? { bellTo: r.bellTo } : {}), place: r.place, who: r.who, text: r.text })),
    };
  }
  return {
    kind: 'confront', id: key.id, intro: key.intro, witnessName: key.witnessName,
    statements: key.statements.map((s) => ({ id: s.id, text: s.text, answer: s.answer })),
    evidence: key.evidenceList.map((e) => ({ ...e })),
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const MALFORMED: CheckResult = { correct: false, message: 'That answer was not readable. Try again.', detail: { malformed: true } };

// ---------- scale ----------
/** Answer: { weigh: { left: string[], right: string[] } } to load the balance, or { pick: itemId } to name the false weight. */
function scaleCheck(key: ScaleKey, a: unknown): CheckResult {
  if (!isObj(a)) return MALFORMED;
  const byId = new Map(key.items.map((i) => [i.id, i]));
  if ('weigh' in a) {
    const w = a.weigh;
    if (!isObj(w) || !Array.isArray(w.left) || !Array.isArray(w.right)) return MALFORMED;
    const all = [...w.left, ...w.right];
    if (all.length === 0 || all.length > key.items.length || all.some((x) => typeof x !== 'string' || !byId.has(x)) || new Set(all).size !== all.length) return MALFORMED;
    const sum = (ids: unknown[]) => ids.reduce<number>((t, id) => t + byId.get(id as string)!.mass, 0);
    const l = sum(w.left); const r = sum(w.right);
    const tilt = l === r ? 'level' : l > r ? 'left' : 'right';
    return { correct: false, message: tilt === 'level' ? 'The beam rests level.' : `The ${tilt} pan sinks.`, detail: { tilt } };
  }
  if ('pick' in a) {
    if (typeof a.pick !== 'string' || !byId.has(a.pick)) return MALFORMED;
    if (a.pick === key.answer) return { correct: true, message: 'That weight pulls against its own stamp.' };
    const it = byId.get(a.pick)!;
    return { correct: false, message: it.side === 'ref' ? 'The board\'s reference weights are not in question.' : 'That one matches its reference. Weigh it against the same stamp.' };
  }
  return MALFORMED;
}

// ---------- inn ----------
/** Answer: { canOpen: { [personId]: boolean } } for every person: could they open Room 6 at the seventh bell? */
function innCheck(key: InnKey, a: unknown): CheckResult {
  if (!isObj(a) || !isObj(a.canOpen)) return MALFORMED;
  const given = a.canOpen;
  const ids = key.people.map((p) => p.id);
  if (Object.keys(given).length !== ids.length || ids.some((id) => typeof given[id] !== 'boolean')) return MALFORMED;
  const yesWrong = ids.filter((id) => given[id] === true && !key.canOpenRoom6At7thBell[id]);
  const noWrong = ids.filter((id) => given[id] === false && key.canOpenRoom6At7thBell[id]);
  if (!yesWrong.length && !noWrong.length) return { correct: true, message: 'The records leave one person with the key.' };
  const message = noWrong.length && yesWrong.length ? 'Some of your answers do not fit the records.'
    : noWrong.length ? 'Someone you ruled out is not ruled out by the records. Check the key records again.'
    : 'You let someone through whom the records rule out. Check where they were.';
  return { correct: false, message, detail: { wrong: yesWrong.length + noWrong.length } };
}

// ---------- confront ----------
/** Answer: { challenges: [{ statement, evidence }, ...] }, cumulative. Replies come back per challenge in detail.replies. */
function confrontCheck(key: ConfrontKey, a: unknown): CheckResult {
  if (!isObj(a) || !Array.isArray(a.challenges) || a.challenges.length === 0 || a.challenges.length > 24) return MALFORMED;
  const stIds = new Set(key.statements.map((s) => s.id));
  const evIds = new Set(key.evidenceList.map((e) => e.id));
  const cracked = new Set<string>();
  const replies: Array<{ statement: string; evidence: string; state: 'holds' | 'wavers' | 'cracks'; line: string; note?: string }> = [];
  for (const c of a.challenges) {
    if (!isObj(c) || typeof c.statement !== 'string' || typeof c.evidence !== 'string' || !stIds.has(c.statement) || !evIds.has(c.evidence)) return MALFORMED;
    const crack = key.cracks.find((k) => k.statement === c.statement && k.evidence === c.evidence);
    if (crack) { cracked.add(crack.id); replies.push({ statement: c.statement, evidence: c.evidence, state: 'cracks', line: crack.deflectLine, note: crack.summary }); continue; }
    const part = key.partial.find((p) => p.statement === c.statement && p.evidence === c.evidence);
    replies.push({ statement: c.statement, evidence: c.evidence, state: part ? 'wavers' : 'holds', line: part ? part.line : key.holdLine });
  }
  const correct = key.cracks.every((k) => cracked.has(k.id));
  return { correct, message: correct ? 'Both of his claims have fallen.' : `${cracked.size} of ${key.cracks.length} claims broken.`, detail: { replies, broken: cracked.size } };
}

export function check(key: PuzzleKey, answer: unknown): CheckResult {
  if (key.kind === 'scale') return scaleCheck(key, answer);
  if (key.kind === 'inn') return innCheck(key, answer);
  return confrontCheck(key, answer);
}
