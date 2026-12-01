/**
 * Personal story layer (pure). After each personal verdict the player makes ONE decision: show mercy or stay firm.
 * Decisions are stored per player, change which case pool the next case comes from, change the letter that arrives,
 * raise a relationship with a recurring character, and can unlock an optional side quest and a title.
 * Everything is fiction for practice play. It never touches ranked play.
 */
export type Choice = 'mercy' | 'firm';
export type SideKind = 'favour' | 'audit';
export type StoryState = {
  mercy: number; firm: number;
  decisions: Record<string, Choice>;          // caseId -> choice (one per case, cannot be changed)
  last: { caseId: string; choice: Choice } | null;
  rel: Record<string, number>;                // recurring character id -> relationship points
  offer: SideKind | null;                     // side quest waiting for a yes/no
  sidesTaken: SideKind[];                     // offered and answered (accepted or declined): each is offered once
  titles: string[];                           // earned by solving a side quest correctly
};
export const emptyStory = (): StoryState => ({ mercy: 0, firm: 0, decisions: {}, last: null, rel: {}, offer: null, sidesTaken: [], titles: [] });

export const CLERKS = {
  wafaa: { id: 'wafaa', name: 'Clerk Wafaa', role: 'court archivist', likes: 'mercy' as Choice },
  tarek: { id: 'tarek', name: 'Inspector Tarek', role: 'market inspector', likes: 'firm' as Choice },
} as const;
export const SIDE: Record<SideKind, { name: string; blurb: string; title: string; by: keyof typeof CLERKS }> = {
  favour: { name: "The Archivist's Favour", blurb: 'Clerk Wafaa asks you to look at a file the court nearly overlooked. Optional.', title: 'Keeper of Second Chances', by: 'wafaa' },
  audit: { name: "The Inspector's Audit", blurb: 'Inspector Tarek wants a second pair of eyes on a tangled set of records. Optional.', title: 'Stern Eye of the Market', by: 'tarek' },
};

export function migrateStory(raw: unknown): StoryState {
  const b = emptyStory();
  if (!raw || typeof raw !== 'object') return b;
  const r = raw as Partial<StoryState>;
  const side = (x: unknown): x is SideKind => x === 'favour' || x === 'audit';
  return {
    mercy: Number.isFinite(r.mercy) ? Math.max(0, r.mercy as number) : 0, firm: Number.isFinite(r.firm) ? Math.max(0, r.firm as number) : 0,
    decisions: r.decisions && typeof r.decisions === 'object' ? r.decisions : {},
    last: r.last && typeof r.last === 'object' && (r.last.choice === 'mercy' || r.last.choice === 'firm') && typeof r.last.caseId === 'string' ? r.last : null,
    rel: r.rel && typeof r.rel === 'object' ? r.rel : {},
    offer: side(r.offer) ? r.offer : null,
    sidesTaken: Array.isArray(r.sidesTaken) ? r.sidesTaken.filter(side) : [],
    titles: Array.isArray(r.titles) ? r.titles.filter((t) => typeof t === 'string') : [],
  };
}

export const leaning = (s: StoryState): Choice | 'balanced' => (s.mercy === s.firm ? 'balanced' : s.mercy > s.firm ? 'mercy' : 'firm');

/** Pure. Returns null when the decision is not allowed (already decided). */
export function decide(s: StoryState, caseId: string, choice: Choice): StoryState | null {
  if (s.decisions[caseId]) return null;
  const n: StoryState = { ...s, decisions: { ...s.decisions, [caseId]: choice }, last: { caseId, choice }, rel: { ...s.rel } };
  n[choice] += 1;
  for (const c of Object.values(CLERKS)) if (c.likes === choice) n.rel[c.id] = (n.rel[c.id] ?? 0) + 1;
  const want: SideKind | null = n.mercy >= 2 && n.mercy > n.firm ? 'favour' : n.firm >= 2 && n.firm > n.mercy ? 'audit' : null;
  n.offer = want && !n.sidesTaken.includes(want) ? want : s.offer && s.offer === want ? s.offer : null;
  return n;
}
/** Answer the side quest offer. */
export function answerOffer(s: StoryState, accept: boolean): { story: StoryState; kind: SideKind | null } {
  if (!s.offer) return { story: s, kind: null };
  return { story: { ...s, offer: null, sidesTaken: [...s.sidesTaken, s.offer] }, kind: accept ? s.offer : null };
}
export const playerTitle = (s: StoryState): string | null => s.titles.length ? s.titles[s.titles.length - 1]! : null;

/** The letter at the top of the next case. Depends on the last decision and on how close the player is to each clerk. */
export function letterFor(s: StoryState, lastTitle: string | null): { from: string; text: string } | null {
  if (!s.last) return null;
  const mercy = s.last.choice === 'mercy';
  const c = mercy ? CLERKS.wafaa : CLERKS.tarek; const pts = s.rel[c.id] ?? 0;
  const about = lastTitle ? `"${lastTitle}"` : 'your last ruling';
  const base = mercy
    ? `People in the Old City are talking about ${about}. They say this court listens before it judges.`
    : `The market is talking about ${about}. Traders say this court does not bend for a good story.`;
  const warm = pts >= 3 ? ` I now bring you files myself, because I trust your hand.` : pts === 2 ? ` I will keep sending you files.` : ` A new file is on your desk.`;
  const rival = (s.rel[(mercy ? CLERKS.tarek : CLERKS.wafaa).id] ?? 0) >= 2 ? ` ${mercy ? 'Inspector Tarek' : 'Clerk Wafaa'} has noticed your changing path.` : '';
  return { from: `${c.name}, ${c.role}`, text: base + warm + rival };
}
