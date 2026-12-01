/** Async duel: pure rules shared by the server route, the client and the unit tests. No I/O, no randomness inside. */
export const DUEL_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L lookalikes
export const DUEL_CODE_LEN = 8;
export const DUEL_MAX_PLAYERS = 2;

export type DuelMeta = {
  id: string;
  caseId: string;
  budget: number;
  creator: string;
  joiner: string | null;
  createdAt: number;
};

/** Build a code from caller-supplied random bytes (server passes crypto bytes; tests pass fixed ones). */
export function codeFromBytes(bytes: ArrayLike<number>): string {
  let s = '';
  for (let i = 0; i < DUEL_CODE_LEN; i++) s += DUEL_ALPHABET[(bytes[i] ?? 0) % DUEL_ALPHABET.length];
  return s;
}

/** Accept a bare code, a code with dashes/spaces, or a pasted link that carries the code (?duel=CODE, #CODE, /CODE). */
export function parseInvite(input: string): string | null {
  const s = String(input ?? '').trim().toUpperCase();
  if (!s) return null;
  const re = new RegExp(`(?:^|[^${DUEL_ALPHABET}])([${DUEL_ALPHABET}]{${DUEL_CODE_LEN}})(?![${DUEL_ALPHABET}])`);
  const direct = s.replace(/[\s-]/g, '');
  if (direct.length === DUEL_CODE_LEN && [...direct].every((ch) => DUEL_ALPHABET.includes(ch))) return direct;
  const keyed = s.match(new RegExp(`DUEL=([${DUEL_ALPHABET}]{${DUEL_CODE_LEN}})`));
  if (keyed) return keyed[1]!;
  const m = s.match(re);
  return m ? m[1]! : null;
}

export const inviteLink = (code: string) => `duel:${code}`;

/** Deterministic case choice: both players get this one case. */
export function pickCaseId(ids: readonly string[], id: string): string | null {
  if (!ids.length) return null;
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ids[(h >>> 0) % ids.length]!;
}

export function newDuel(id: string, caseIds: readonly string[], budgetOf: (caseId: string) => number | undefined, creator: string, now: number): DuelMeta | null {
  const caseId = pickCaseId(caseIds, id);
  const budget = caseId ? budgetOf(caseId) : undefined;
  if (!caseId || budget === undefined) return null;
  return { id, caseId, budget, creator, joiner: null, createdAt: now };
}

export type JoinResult = { ok: true; meta: DuelMeta; role: 'creator' | 'joiner'; changed: boolean } | { ok: false; code: 403 | 409; message: string };
export function joinDuel(m: DuelMeta, user: string): JoinResult {
  if (m.creator === user) return { ok: true, meta: m, role: 'creator', changed: false };
  if (m.joiner === user) return { ok: true, meta: m, role: 'joiner', changed: false };
  if (m.joiner !== null) return { ok: false, code: 409, message: 'this duel already has two players' };
  return { ok: true, meta: { ...m, joiner: user }, role: 'joiner', changed: true };
}
export const roleOf = (m: DuelMeta, user: string): 'creator' | 'joiner' | null => (m.creator === user ? 'creator' : m.joiner === user ? 'joiner' : null);
export const opponentOf = (m: DuelMeta, user: string): string | null => (m.creator === user ? m.joiner : m.joiner === user ? m.creator : null);

export type DuelResult = { score: number; verdictCorrect: boolean; questionsLeft: number };
export type Outcome = { winner: 'me' | 'them' | 'draw'; mine: DuelResult; theirs: DuelResult };

/** Winner by server score. Tie-break: right verdict, then fewer questions spent. Otherwise a draw. */
export function outcomeFor(mine: DuelResult | null, theirs: DuelResult | null): Outcome | null {
  if (!mine || !theirs) return null;
  const cmp = (a: DuelResult, b: DuelResult): number =>
    a.score - b.score || Number(a.verdictCorrect) - Number(b.verdictCorrect) || a.questionsLeft - b.questionsLeft;
  const d = cmp(mine, theirs);
  return { winner: d > 0 ? 'me' : d < 0 ? 'them' : 'draw', mine, theirs };
}

export const kMeta = (id: string) => `duel:${id}:meta`;
export const kSess = (id: string, u: string) => `duel:${id}:s:${u}`;
export const kRes = (id: string, u: string) => `duel:${id}:r:${u}`;
export const kDone = (id: string, u: string) => `duel:${id}:d:${u}`;
export const kLock = (id: string, u: string) => `duel:${id}:l:${u}`;
export const kMine = (u: string) => `duel:u:${u}`;

export type DuelInfo = {
  id: string; role: 'creator' | 'joiner'; opponent: string | null; opponentDone: boolean; budget: number;
  outcome: Outcome | null;
};
