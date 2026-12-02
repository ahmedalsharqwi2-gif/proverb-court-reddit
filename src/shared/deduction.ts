/**
 * Deduction board: pure logic shared by the client component and the server.
 * No DOM, no I/O, no randomness, and no access to any case solution.
 * Every operation is immutable and returns { ok, board } or { ok: false, message }.
 * The server rebuilds any client-sent board with validateBoard, which replays it through the same reducer.
 */
import type { Ref } from './mystery-types.ts';

// ---------- limits ----------
export const LIMITS = {
  pinned: 6, links: 24, marks: 12, lanes: 3, laneItems: 10, laneLabel: 24,
  hypotheses: 4, groups: 5, groupItems: 12, groupName: 24, note: 140,
} as const;

// ---------- types ----------
/** A player-drawn connection. 'backs': statement (q:) is backed by an object (e:). 'contradicts': the player says two things cannot both be true. */
export type LinkKind = 'backs' | 'contradicts';
export type Link = { id: string; kind: LinkKind; a: Ref; b: Ref; note: string };
export type Lane = { id: string; label: string; refs: Ref[] };
export type Hypothesis = {
  id: string; verdictId: string; reasonId: string | null;
  support: Ref[]; status: 'open' | 'rejected'; rejectedBecause: Ref | null;
};
export type Folder = { id: string; name: string; refs: Ref[] };
export type Board = {
  v: 1; caseId: string;
  pinned: Ref[]; links: Link[]; lanes: Lane[]; hypotheses: Hypothesis[]; folders: Folder[];
  leading: string | null;
};
/** What the reducer needs from the case. Built from public data plus the session notebook, never from the solution. */
export type BoardContext = {
  caseId: string;
  known: ReadonlySet<Ref>;          // refs the player has discovered (session notebook)
  verdictIds: readonly string[];
  reasonIds: readonly string[];
  maxSupport: number;
  maxContradictions: number;
};

export type Action =
  | { type: 'pin'; ref: Ref } | { type: 'unpin'; ref: Ref }
  | { type: 'connect'; statement: Ref; evidence: Ref; note?: string } | { type: 'disconnect'; statement: Ref; evidence: Ref }
  | { type: 'mark'; a: Ref; b: Ref; note?: string } | { type: 'unmark'; a: Ref; b: Ref }
  | { type: 'lane'; id: string; label: string; refs: Ref[] } | { type: 'laneAdd'; id: string; ref: Ref }
  | { type: 'laneMove'; id: string; ref: Ref; by: -1 | 1 } | { type: 'laneRemove'; id: string; ref: Ref } | { type: 'laneDelete'; id: string }
  | { type: 'hypothesis'; verdictId: string; reasonId?: string | null }
  | { type: 'setReason'; hypothesisId: string; reasonId: string | null }
  | { type: 'cite'; hypothesisId: string; ref: Ref } | { type: 'uncite'; hypothesisId: string; ref: Ref }
  | { type: 'reject'; hypothesisId: string; because?: Ref | null } | { type: 'reopen'; hypothesisId: string }
  | { type: 'lead'; hypothesisId: string | null }
  | { type: 'folder'; id: string; name: string } | { type: 'folderAdd'; id: string; ref: Ref }
  | { type: 'folderRemove'; ref: Ref } | { type: 'folderDelete'; id: string };

export type Step = { ok: true; board: Board } | { ok: false; message: string };

export const emptyBoard = (caseId: string): Board => ({
  v: 1, caseId, pinned: [], links: [], lanes: [], hypotheses: [], folders: [], leading: null,
});

// ---------- helpers ----------
const fail = (message: string): Step => ({ ok: false, message });
const done = (board: Board): Step => ({ ok: true, board });
/** Plain text only: control characters stripped, whitespace collapsed, length capped. Clients still render with textContent. */
export function cleanText(s: unknown, max: number): string {
  if (typeof s !== 'string') return '';
  return s.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
const isRef = (r: unknown): r is Ref => typeof r === 'string' && /^[qe]:[A-Za-z0-9_.-]{1,64}$/.test(r);
const isId = (s: unknown): s is string => typeof s === 'string' && /^[A-Za-z0-9_.:-]{1,64}$/.test(s);
const pairKey = (a: Ref, b: Ref): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const linkId = (kind: LinkKind, a: Ref, b: Ref): string => `${kind}:${kind === 'contradicts' ? pairKey(a, b) : `${a}|${b}`}`;
const knownErr = (ctx: BoardContext, ...refs: Ref[]): string | null => {
  for (const r of refs) { if (!isRef(r)) return 'bad reference'; if (!ctx.known.has(r)) return 'you can only use what you have discovered'; }
  return null;
};
const hid = (verdictId: string): string => `h:${verdictId}`;

/** One entry point for both client and server. Never marks a contradiction by itself: only a 'mark' action does. */
export function apply(b: Board, act: Action, ctx: BoardContext): Step {
  if (b.caseId !== ctx.caseId) return fail('board belongs to another case');
  const err = (e: string | null): Step | null => (e ? fail(e) : null);
  switch (act.type) {
    case 'pin': {
      const e = err(knownErr(ctx, act.ref)); if (e) return e;
      if (b.pinned.includes(act.ref)) return done(b);
      if (b.pinned.length >= LIMITS.pinned) return fail(`you can pin up to ${LIMITS.pinned} documents`);
      return done({ ...b, pinned: [...b.pinned, act.ref] });
    }
    case 'unpin': return done({ ...b, pinned: b.pinned.filter((r) => r !== act.ref) });
    case 'connect': {
      const e = err(knownErr(ctx, act.statement, act.evidence)); if (e) return e;
      if (!act.statement.startsWith('q:') || !act.evidence.startsWith('e:')) return fail('connect a statement to an object');
      const id = linkId('backs', act.statement, act.evidence);
      if (b.links.some((l) => l.id === id)) return done(b);
      if (b.links.length >= LIMITS.links) return fail('too many links');
      return done({ ...b, links: [...b.links, { id, kind: 'backs', a: act.statement, b: act.evidence, note: cleanText(act.note, LIMITS.note) }] });
    }
    case 'disconnect': return done({ ...b, links: b.links.filter((l) => l.id !== linkId('backs', act.statement, act.evidence)) });
    case 'mark': {
      const e = err(knownErr(ctx, act.a, act.b)); if (e) return e;
      if (act.a === act.b) return fail('a clue cannot clash with itself');
      const id = linkId('contradicts', act.a, act.b);
      if (b.links.some((l) => l.id === id)) return done(b);
      if (b.links.filter((l) => l.kind === 'contradicts').length >= LIMITS.marks) return fail(`you can mark up to ${LIMITS.marks} clashes`);
      if (b.links.length >= LIMITS.links) return fail('too many links');
      const [x, y] = act.a < act.b ? [act.a, act.b] : [act.b, act.a];
      return done({ ...b, links: [...b.links, { id, kind: 'contradicts', a: x, b: y, note: cleanText(act.note, LIMITS.note) }] });
    }
    case 'unmark': return done({ ...b, links: b.links.filter((l) => l.id !== linkId('contradicts', act.a, act.b)) });
    case 'lane': {
      if (!isId(act.id)) return fail('bad timeline id');
      const refs = [...new Set(act.refs)];
      if (refs.length !== act.refs.length || refs.length > LIMITS.laneItems) return fail('bad timeline');
      const e = err(knownErr(ctx, ...refs)); if (e) return e;
      const lane = { id: act.id, label: cleanText(act.label, LIMITS.laneLabel) || 'Timeline', refs };
      const has = b.lanes.some((l) => l.id === act.id);
      if (!has && b.lanes.length >= LIMITS.lanes) return fail(`up to ${LIMITS.lanes} timelines`);
      return done({ ...b, lanes: has ? b.lanes.map((l) => (l.id === act.id ? lane : l)) : [...b.lanes, lane] });
    }
    case 'laneAdd': {
      const lane = b.lanes.find((l) => l.id === act.id); if (!lane) return fail('unknown timeline');
      const e = err(knownErr(ctx, act.ref)); if (e) return e;
      if (lane.refs.includes(act.ref)) return done(b);
      if (lane.refs.length >= LIMITS.laneItems) return fail('that timeline is full');
      return done({ ...b, lanes: b.lanes.map((l) => (l.id === act.id ? { ...l, refs: [...l.refs, act.ref] } : l)) });
    }
    case 'laneMove': {
      const lane = b.lanes.find((l) => l.id === act.id); if (!lane) return fail('unknown timeline');
      const i = lane.refs.indexOf(act.ref); const j = i + act.by;
      if (i < 0) return fail('not on this timeline');
      if (j < 0 || j >= lane.refs.length) return done(b);
      const refs = [...lane.refs]; [refs[i], refs[j]] = [refs[j]!, refs[i]!];
      return done({ ...b, lanes: b.lanes.map((l) => (l.id === act.id ? { ...l, refs } : l)) });
    }
    case 'laneRemove': return done({ ...b, lanes: b.lanes.map((l) => (l.id === act.id ? { ...l, refs: l.refs.filter((r) => r !== act.ref) } : l)) });
    case 'laneDelete': return done({ ...b, lanes: b.lanes.filter((l) => l.id !== act.id) });
    case 'hypothesis': {
      if (!ctx.verdictIds.includes(act.verdictId)) return fail('unknown verdict');
      if (act.reasonId != null && !ctx.reasonIds.includes(act.reasonId)) return fail('unknown reason');
      const id = hid(act.verdictId);
      const ex = b.hypotheses.find((h) => h.id === id);
      if (ex) return done(ex.status === 'rejected' ? { ...b, hypotheses: b.hypotheses.map((h) => (h.id === id ? { ...h, status: 'open', rejectedBecause: null } : h)) } : b);
      if (b.hypotheses.length >= LIMITS.hypotheses) return fail(`up to ${LIMITS.hypotheses} ideas`);
      const h: Hypothesis = { id, verdictId: act.verdictId, reasonId: act.reasonId ?? null, support: [], status: 'open', rejectedBecause: null };
      return done({ ...b, hypotheses: [...b.hypotheses, h], leading: b.leading ?? id });
    }
    case 'setReason': {
      if (act.reasonId != null && !ctx.reasonIds.includes(act.reasonId)) return fail('unknown reason');
      if (!b.hypotheses.some((h) => h.id === act.hypothesisId)) return fail('unknown idea');
      return done({ ...b, hypotheses: b.hypotheses.map((h) => (h.id === act.hypothesisId ? { ...h, reasonId: act.reasonId } : h)) });
    }
    case 'cite': {
      const h = b.hypotheses.find((x) => x.id === act.hypothesisId); if (!h) return fail('unknown idea');
      const e = err(knownErr(ctx, act.ref)); if (e) return e;
      if (h.support.includes(act.ref)) return done(b);
      if (h.support.length >= ctx.maxSupport) return fail(`you can cite up to ${ctx.maxSupport} supports`);
      return done({ ...b, hypotheses: b.hypotheses.map((x) => (x === h ? { ...x, support: [...x.support, act.ref] } : x)) });
    }
    case 'uncite': return done({ ...b, hypotheses: b.hypotheses.map((h) => (h.id === act.hypothesisId ? { ...h, support: h.support.filter((r) => r !== act.ref) } : h)) });
    case 'reject': {
      const h = b.hypotheses.find((x) => x.id === act.hypothesisId); if (!h) return fail('unknown idea');
      if (act.because != null) { const e = err(knownErr(ctx, act.because)); if (e) return e; }
      const hypotheses = b.hypotheses.map((x) => (x === h ? { ...x, status: 'rejected' as const, rejectedBecause: act.because ?? null } : x));
      const leading = b.leading === h.id ? (hypotheses.find((x) => x.status === 'open')?.id ?? null) : b.leading;
      return done({ ...b, hypotheses, leading });
    }
    case 'reopen': {
      if (!b.hypotheses.some((h) => h.id === act.hypothesisId)) return fail('unknown idea');
      return done({ ...b, hypotheses: b.hypotheses.map((h) => (h.id === act.hypothesisId ? { ...h, status: 'open', rejectedBecause: null } : h)) });
    }
    case 'lead': {
      if (act.hypothesisId === null) return done({ ...b, leading: null });
      const h = b.hypotheses.find((x) => x.id === act.hypothesisId);
      if (!h || h.status !== 'open') return fail('only an open idea can lead');
      return done({ ...b, leading: h.id });
    }
    case 'folder': {
      if (!isId(act.id)) return fail('bad folder id');
      const name = cleanText(act.name, LIMITS.groupName) || 'Folder';
      const has = b.folders.some((f) => f.id === act.id);
      if (!has && b.folders.length >= LIMITS.groups) return fail(`up to ${LIMITS.groups} folders`);
      return done({ ...b, folders: has ? b.folders.map((f) => (f.id === act.id ? { ...f, name } : f)) : [...b.folders, { id: act.id, name, refs: [] }] });
    }
    case 'folderAdd': {
      const f = b.folders.find((x) => x.id === act.id); if (!f) return fail('unknown folder');
      const e = err(knownErr(ctx, act.ref)); if (e) return e;
      if (f.refs.includes(act.ref)) return done(b);
      if (f.refs.length >= LIMITS.groupItems) return fail('that folder is full');
      // A clue lives in one folder at a time: adding moves it.
      return done({ ...b, folders: b.folders.map((x) => (x.id === act.id ? { ...x, refs: [...x.refs, act.ref] } : { ...x, refs: x.refs.filter((r) => r !== act.ref) })) });
    }
    case 'folderRemove': return done({ ...b, folders: b.folders.map((f) => ({ ...f, refs: f.refs.filter((r) => r !== act.ref) })) });
    case 'folderDelete': return done({ ...b, folders: b.folders.filter((f) => f.id !== act.id) });
  }
}

// ---------- server-side validation ----------
/** Rebuild an untrusted board (parsed JSON) through the reducer. Anything invalid rejects the whole board; unknown fields are dropped. */
export function validateBoard(raw: unknown, ctx: BoardContext): { ok: true; board: Board } | { ok: false; message: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, message: 'bad board' };
  const r = raw as Record<string, unknown>;
  if (r.v !== 1 || r.caseId !== ctx.caseId) return { ok: false, message: 'board belongs to another case' };
  const arr = (k: string): unknown[] => (Array.isArray(r[k]) ? (r[k] as unknown[]) : []);
  const obj = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {});
  const refs = (x: unknown): Ref[] => (Array.isArray(x) ? (x as unknown[]).filter((y): y is Ref => typeof y === 'string') : []);
  if (arr('pinned').length > LIMITS.pinned || arr('links').length > LIMITS.links || arr('lanes').length > LIMITS.lanes ||
      arr('hypotheses').length > LIMITS.hypotheses || arr('folders').length > LIMITS.groups) return { ok: false, message: 'board too large' };
  const acts: Action[] = [];
  for (const p of arr('pinned')) acts.push({ type: 'pin', ref: String(p) });
  for (const l of arr('links').map(obj)) {
    if (l.kind === 'backs') acts.push({ type: 'connect', statement: String(l.a), evidence: String(l.b), note: cleanText(l.note, LIMITS.note) });
    else if (l.kind === 'contradicts') acts.push({ type: 'mark', a: String(l.a), b: String(l.b), note: cleanText(l.note, LIMITS.note) });
    else return { ok: false, message: 'bad link' };
  }
  for (const l of arr('lanes').map(obj)) acts.push({ type: 'lane', id: String(l.id), label: String(l.label ?? ''), refs: refs(l.refs) });
  for (const h of arr('hypotheses').map(obj)) {
    const verdictId = String(h.verdictId);
    acts.push({ type: 'hypothesis', verdictId, reasonId: typeof h.reasonId === 'string' ? h.reasonId : null });
    for (const s of refs(h.support)) acts.push({ type: 'cite', hypothesisId: hid(verdictId), ref: s });
    if (h.status === 'rejected') acts.push({ type: 'reject', hypothesisId: hid(verdictId), because: typeof h.rejectedBecause === 'string' ? h.rejectedBecause : null });
  }
  for (const f of arr('folders').map(obj)) {
    acts.push({ type: 'folder', id: String(f.id), name: String(f.name ?? '') });
    for (const x of refs(f.refs)) acts.push({ type: 'folderAdd', id: String(f.id), ref: x });
  }
  let b = emptyBoard(ctx.caseId);
  for (const a of acts) { const s = apply(b, a, ctx); if (!s.ok) return { ok: false, message: s.message }; b = s.board; }
  b = { ...b, leading: null };
  if (typeof r.leading === 'string') { const s = apply(b, { type: 'lead', hypothesisId: r.leading }, ctx); if (!s.ok) return { ok: false, message: s.message }; b = s.board; }
  return { ok: true, board: b };
}

// ---------- queries ----------
/** The final submission the existing verdict route already understands. Only the leading open idea is submitted. */
export type Submission = { verdictId: string; reasonId: string; support: Ref[]; contradictions: Array<[Ref, Ref]> };
export function toSubmission(b: Board, ctx: BoardContext): { ok: true; submission: Submission } | { ok: false; message: string } {
  const h = b.hypotheses.find((x) => x.id === b.leading && x.status === 'open');
  if (!h) return { ok: false, message: 'choose a leading idea first' };
  if (!h.reasonId) return { ok: false, message: 'say what carries your idea' };
  // The player's own marks, in the order they made them, capped by what the case allows.
  const marks = b.links.filter((l) => l.kind === 'contradicts').slice(0, ctx.maxContradictions).map((l): [Ref, Ref] => [l.a, l.b]);
  return { ok: true, submission: { verdictId: h.verdictId, reasonId: h.reasonId, support: [...h.support], contradictions: marks } };
}

export type LaneComparison = {
  shared: Ref[]; onlyA: Ref[]; onlyB: Ref[];
  /** Pairs of shared refs that the two timelines order differently. */
  reordered: Array<[Ref, Ref]>;
  /** First shared position where the two orders stop agreeing; null when they agree. */
  firstDivergence: Ref | null;
};
/** Compares two player-built timelines. Uses only the player's own ordering, never the case truth. */
export function compareLanes(a: Lane, b: Lane): LaneComparison {
  const inB = new Set(b.refs); const inA = new Set(a.refs);
  const sa = a.refs.filter((r) => inB.has(r)); const sb = b.refs.filter((r) => inA.has(r));
  const reordered: Array<[Ref, Ref]> = [];
  for (let i = 0; i < sa.length; i++) for (let j = i + 1; j < sa.length; j++) {
    if (sb.indexOf(sa[i]!) > sb.indexOf(sa[j]!)) reordered.push([sa[i]!, sa[j]!]);
  }
  const k = sa.findIndex((r, i) => sb[i] !== r);
  return { shared: sa, onlyA: a.refs.filter((r) => !inB.has(r)), onlyB: b.refs.filter((r) => !inA.has(r)), reordered, firstDivergence: k < 0 ? null : sa[k]! };
}

/** Refs the player has not placed anywhere on the board yet (pin, link, lane, folder or idea). */
export function unplaced(b: Board, all: readonly Ref[]): Ref[] {
  const used = new Set<Ref>([...b.pinned, ...b.links.flatMap((l) => [l.a, l.b]), ...b.lanes.flatMap((l) => l.refs), ...b.folders.flatMap((f) => f.refs), ...b.hypotheses.flatMap((h) => h.support)]);
  return all.filter((r) => !used.has(r));
}
