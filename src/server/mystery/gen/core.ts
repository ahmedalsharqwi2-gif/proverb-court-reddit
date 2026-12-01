// @ts-nocheck: vendored generator, checked by tools/test-procedural.ts instead
/** Seeded, rule-based, truth-first case generator core. No LLM, no network, no Math.random. */
export type Ref = string;
export type MysteryCase = {
  id: string; title: string; subtitle: string; fiction: string; setting: string; intro: string;
  questionBudget: number; maxSupport: number; maxContradictions: number;
  characters: Array<{ id: string; name: string; role: string; blurb: string }>;
  evidence: Array<{ id: string; title: string; kind: string; glance: string; detail: string }>;
  questions: Array<{ id: string; characterId: string; text: string; answer: string }>;
  verdicts: Array<{ id: string; text: string }>;
  reasons: Array<{ id: string; text: string }>;
  solution: {
    verdictId: string; reasonId: string; decisive: Ref[];
    contradictions: Array<{ id: string; summary: string; pairs: Array<[Ref, Ref]> }>;
    truth: string; missed: Record<string, string>;
  };
  proverb: { ar: string; en: string; note: string; sources: string[] };
  explanation: string;
};

// ---- seeded RNG (xmur3 + mulberry32) ----
function xmur3(str: string) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; }
export class Rng {
  private a: number;
  constructor(seed: string) { this.a = xmur3(seed)(); }
  next(): number { let t = (this.a += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(n: number): number { return Math.floor(this.next() * n); }
  pick<T>(a: readonly T[]): T { return a[this.int(a.length)]; }
  chance(p: number): boolean { return this.next() < p; }
  shuffle<T>(a: readonly T[]): T[] { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = this.int(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }
}

// ---- hidden-truth model ----
export type Fact = { s: string; a: string; v: string };
export type Con = { a: string; allowed: string[] };
export type Src = { ref: Ref; reliable: boolean; facts: Fact[]; cons: Con[]; claims: Fact[]; note: string };
export type Model = {
  domain: 'attr' | 'time' | 'order' | 'sum';
  suspects: string[]; culprit: string;
  srcs: Src[];
  travel?: Record<string, Record<string, number>>; scene?: string;
};

const parseSeen = (v: string) => { const [p, t] = v.split('@'); return { p, t: Number(t) }; };
const tr = (m: Model, x: string, y: string) => (x === y ? 0 : m.travel![x]?.[y] ?? m.travel![y]?.[x] ?? 999);

function knowledge(m: Model, refs: Set<Ref>) {
  const facts: Fact[] = []; const cons: Con[] = [];
  for (const s of m.srcs) if (s.reliable && refs.has(s.ref)) { facts.push(...s.facts); cons.push(...s.cons); }
  return { facts, cons };
}
function perms<T>(a: T[]): T[][] { if (a.length <= 1) return [a]; return a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])); }
function okOrders(m: Model, K: { facts: Fact[] }): string[][] {
  return perms(m.suspects).filter((o) => K.facts.every((f) => f.a !== 'before' || o.indexOf(f.s) < o.indexOf(f.v)));
}
const MEMO = new Map<string, Array<Record<string, number>>>();
function okAssign(m: Model, K: { facts: Fact[] }): Array<Record<string, number>> {
  const key = m.suspects.join(',') + '|' + K.facts.filter((f) => f.a === 'sum').map((f) => f.s + '=' + f.v).sort().join(';');
  const hit = MEMO.get(key); if (hit) return hit; if (MEMO.size > 20000) MEMO.clear();
  const res = okAssign0(m, K); MEMO.set(key, res); return res;
}
function okAssign0(m: Model, K: { facts: Fact[] }): Array<Record<string, number>> {
  const out: Array<Record<string, number>> = []; const n = m.suspects.length; const idx = new Array(n).fill(1);
  const rec = (i: number, cur: Record<string, number>) => {
    if (i === n) { if (K.facts.every((f) => f.a !== 'sum' || f.s.split(',').reduce((t, x) => t + cur[x], 0) === Number(f.v))) out.push({ ...cur }); return; }
    for (let v = 1; v <= 9; v++) { cur[m.suspects[i]] = v; rec(i + 1, cur); }
  };
  void idx; rec(0, {}); return out;
}
function consistent(m: Model, K: { facts: Fact[]; cons: Con[] }, s: string): boolean {
  if (m.domain === 'attr') {
    for (const c of K.cons) for (const f of K.facts) if (f.s === s && f.a === c.a && !c.allowed.includes(f.v)) return false;
    return true;
  }
  if (m.domain === 'order') { const rc = K.cons.find((x) => x.a === 'rank'); if (!rc) return true; const os = okOrders(m, K); return os.some((o) => rc.allowed.includes(String(o.indexOf(s)))); }
  if (m.domain === 'sum') { const sc = K.cons.find((x) => x.a === 'short'); if (!sc) return true; const as = okAssign(m, K); return as.some((a) => a[s] === Number(sc.allowed[0])); }
  const w = K.cons.find((c) => c.a === 'window'); if (!w) return true;
  const [P, w0, w1] = [w.allowed[0], Number(w.allowed[1]), Number(w.allowed[2])];
  const seen = K.facts.filter((f) => f.s === s && f.a === 'seen').map((f) => parseSeen(f.v));
  for (let tau = w0; tau <= w1; tau++) if (seen.every((x) => Math.abs(x.t - tau) >= tr(m, x.p, P))) return true;
  return false;
}
function linked(m: Model, K: { facts: Fact[]; cons: Con[] }, s: string): boolean {
  if (m.domain === 'attr') return K.cons.some((c) => K.facts.some((f) => f.s === s && f.a === c.a && c.allowed.includes(f.v)));
  if (m.domain === 'order') { const rc = K.cons.find((x) => x.a === 'rank'); if (!rc) return false; const os = okOrders(m, K); return os.length > 0 && os.every((o) => rc.allowed.includes(String(o.indexOf(s)))); }
  if (m.domain === 'sum') { const sc = K.cons.find((x) => x.a === 'short'); if (!sc) return false; const as = okAssign(m, K); return as.length > 0 && as.every((a) => a[s] === Number(sc.allowed[0])); }
  const w = K.cons.find((c) => c.a === 'window'); if (!w) return false;
  const [P, w0, w1] = [w.allowed[0], Number(w.allowed[1]), Number(w.allowed[2])];
  return K.facts.some((f) => { if (f.s !== s || f.a !== 'seen') return false; const x = parseSeen(f.v); return tr(m, x.p, P) <= 10 && x.t >= w0 - 10 && x.t <= w1 + 10; });
}
/** The solvability predicate: exactly one suspect stays consistent with the reliable findings, and that suspect has a positive supporting finding. */
export function solves(m: Model, refs: Set<Ref>): boolean {
  const K = knowledge(m, refs);
  if (!K.cons.length) return false;
  const ok = m.suspects.filter((s) => consistent(m, K, s));
  return ok.length === 1 && ok[0] === m.culprit && linked(m, K, m.culprit);
}
/** Is a claim (an unreliable statement) genuinely contradicted by a reliable finding? */
export function contradicts(m: Model, claim: Fact, f: Fact): boolean {
  if (m.domain === 'order') return claim.a === 'before' && f.a === 'before' && claim.s === f.v && claim.v === f.s;
  if (claim.s !== f.s || claim.a !== f.a) return false;
  if (m.domain === 'attr') return claim.v !== f.v;
  if (m.domain === 'sum') return claim.v !== f.v;
  const a = parseSeen(claim.v), b = parseSeen(f.v);
  return a.p !== b.p ? Math.abs(a.t - b.t) < tr(m, a.p, b.p) : false;
}

export type Analysis = { minQ: number; decisive: Ref[]; minSolutions: number; solvingSets: number; ok: boolean; problems: string[] };
function combos<T>(a: T[], k: number, cb: (c: T[]) => void, start = 0, cur: T[] = []) { if (cur.length === k) { cb(cur); return; } for (let i = start; i < a.length; i++) { cur.push(a[i]); combos(a, k, cb, i + 1, cur); cur.pop(); } }

/** Brute force: every question subset up to the budget (evidence is free, so all evidence is inspected). */
export function analyze(m: Model, qRefs: Ref[], eRefs: Ref[], budget: number): Analysis {
  const problems: string[] = [];
  const allE = new Set(eRefs);
  let minQ = -1, first: Ref[] = [], minSolutions = 0, solvingSets = 0;
  for (let k = 0; k <= budget; k++) {
    let found = 0;
    combos(qRefs, k, (c) => { if (solves(m, new Set([...c, ...allE]))) { found++; solvingSets++; if (minQ < 0) { minQ = k; first = [...c]; } } });
    if (minQ === k) minSolutions = found;
  }
  if (minQ < 0) return { minQ, decisive: [], minSolutions: 0, solvingSets: 0, ok: false, problems: ['unsolvable within budget'] };
  // minimal evidence subset needed given the first minimal question set
  let ev = [...eRefs];
  for (const e of [...eRefs]) { const t = ev.filter((x) => x !== e); if (solves(m, new Set([...first, ...t]))) ev = t; }
  // each question in the set must be necessary
  const qs = first.filter((q) => !solves(m, new Set([...first.filter((x) => x !== q), ...ev])));
  const decisive = [...ev, ...qs];
  // wrong culprits must never solve: check each other suspect cannot be "the unique consistent" with full knowledge
  const full = knowledge(m, new Set([...qRefs, ...eRefs]));
  const consAll = m.suspects.filter((s) => consistent(m, full, s));
  if (consAll.length !== 1 || consAll[0] !== m.culprit) problems.push(`full knowledge leaves ${consAll.join(',')}`);
  return { minQ, decisive, minSolutions, solvingSets, ok: problems.length === 0, problems };
}

// ---- engine validator (verbatim port of validateCase from engine.ts) ----
export function validateCase(c: MysteryCase): string[] {
  const p: string[] = [];
  const evIds = new Set(c.evidence.map((e) => e.id)); const qIds = new Set(c.questions.map((q) => q.id));
  const refOk = (r: string) => (r.startsWith('e:') ? evIds.has(r.slice(2)) : r.startsWith('q:') ? qIds.has(r.slice(2)) : false);
  if (evIds.size !== c.evidence.length) p.push('duplicate evidence id');
  if (qIds.size !== c.questions.length) p.push('duplicate question id');
  if (!c.verdicts.some((v) => v.id === c.solution.verdictId)) p.push('solution verdict missing');
  if (!c.reasons.some((r) => r.id === c.solution.reasonId)) p.push('solution reason missing');
  for (const q of c.questions) if (!c.characters.some((x) => x.id === q.characterId)) p.push(`question ${q.id} unknown character`);
  for (const r of c.solution.decisive) if (!refOk(r)) p.push(`bad decisive ref ${r}`);
  for (const k of c.solution.contradictions) for (const [a, b] of k.pairs) { if (!refOk(a) || !refOk(b)) p.push(`bad pair ${k.id}`); }
  const need = new Set<string>();
  for (const r of c.solution.decisive) if (r.startsWith('q:')) need.add(r);
  for (const k of c.solution.contradictions) {
    const best = k.pairs.map((pr) => pr.filter((r) => r.startsWith('q:')).length).sort((a, b) => a - b)[0] ?? 0;
    const cheapest = [...k.pairs].sort((a, b) => a.filter((r) => r.startsWith('q:') && !need.has(r)).length - b.filter((r) => r.startsWith('q:') && !need.has(r)).length)[0];
    if (cheapest && best >= 0) for (const r of cheapest) if (r.startsWith('q:')) need.add(r);
  }
  if (need.size > c.questionBudget) p.push(`needs ${need.size} questions but budget is ${c.questionBudget}`);
  if (c.questions.length <= c.questionBudget) p.push('budget must be smaller than the question pool (meaningful choices)');
  if (c.solution.decisive.length < 2) p.push('too few decisive refs');
  if (c.solution.decisive.length > c.maxSupport) p.push('maxSupport smaller than decisive refs');
  return p;
}

// ---- content rules (leaks, bias, shape) ----
const BAN_ACCUSE = /\b(stole|thief|guilty|culprit|did it|committed|robbed|is the one who)\b/i;
const BAN_BIAS = /\b(looks?|looked|appearance|skin|ethnic|race|religio\w*|muslim|christian|jewish|tribe|accent|face|ugly|dark-skinned|foreign\w*)\b/i;
export function contentProblems(c: MysteryCase, culpritName: string, secrets: string[]): string[] {
  const p: string[] = [];
  if (c.characters.length < 3 || c.characters.length > 4) p.push('characters must be 3-4');
  if (c.evidence.length !== 6) p.push('evidence must be 6');
  if (c.solution.contradictions.length !== 2) p.push('need 2 contradictions');
  for (const q of c.questions) {
    if (q.answer.includes(culpritName) && BAN_ACCUSE.test(q.answer)) p.push(`answer ${q.id} accuses the culprit`);
    if (BAN_BIAS.test(q.answer) || BAN_BIAS.test(q.text)) p.push(`bias word in ${q.id}`);
  }
  for (const e of c.evidence) {
    if (BAN_BIAS.test(e.detail)) p.push(`bias word in evidence ${e.id}`);
    if (BAN_ACCUSE.test(e.detail) && e.detail.includes(culpritName)) p.push(`evidence ${e.id} accuses`);
    if (e.glance.includes(culpritName)) p.push(`glance ${e.id} names culprit`);
    for (const s of secrets) if (s && new RegExp(`\\b${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(e.glance)) p.push(`glance ${e.id} leaks ${s}`);
  }
  if (new Set(c.evidence.map((e) => e.title)).size !== c.evidence.length) p.push('duplicate evidence titles');
  if (new Set(c.characters.map((x) => x.name)).size !== c.characters.length) p.push('duplicate names');
  if (!c.proverb.sources.length || !c.proverb.ar) p.push('proverb needs sources');
  return p;
}

export const NAMES = ['Karim', 'Nadia', 'Sabri', 'Hoda', 'Tarek', 'Salma', 'Yusuf', 'Layla', 'Omar', 'Mona', 'Hany', 'Dalia', 'Fadi', 'Rania', 'Samir', 'Amal', 'Walid', 'Noura', 'Adel', 'Heba'];
export const fmtTime = (t: number) => { const h = Math.floor(t / 60), m = t % 60; const ap = h >= 12 ? 'pm' : 'am'; const hh = h % 12 === 0 ? 12 : h % 12; return `${hh}:${String(m).padStart(2, '0')} ${ap}`; };

// grouping: pack facts into <= maxGroups sources of 1-2 facts
export function groupFacts<T>(rng: Rng, items: T[], maxGroups: number): T[][] {
  const sh = rng.shuffle(items); const groups: T[][] = [];
  while (sh.length) { const g = [sh.pop()!]; if (sh.length && (rng.chance(0.4) || groups.length + sh.length + 1 > maxGroups)) g.push(sh.pop()!); groups.push(g); }
  return groups;
}
