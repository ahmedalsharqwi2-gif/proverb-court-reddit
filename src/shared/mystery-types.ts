/** Public (client-safe) types for the Court of Mysteries investigation mode.
 *  The hidden solution lives only in src/server/mystery and is never bundled for the client. */
export type Ref = string; // 'q:<questionId>' testimony or 'e:<evidenceId>' evidence detail

export type PublicCharacter = { id: string; name: string; role: string; blurb: string };
export type PublicEvidence = { id: string; title: string; kind: string; glance: string; hotspot?: string };
export type PublicQuestion = { id: string; characterId: string; text: string };
export type PublicChoice = { id: string; text: string };

export type PublicMystery = {
  id: string;
  title: string;
  subtitle: string;
  fiction: string;
  setting: string;
  intro: string;
  questionBudget: number;
  maxSupport: number;
  maxContradictions: number;
  characters: PublicCharacter[];
  evidence: PublicEvidence[];
  questions: PublicQuestion[];
  verdicts: PublicChoice[];
  reasons: PublicChoice[];
  lens?: { kind: string; text: string; step?: string };
  puzzles?: Array<{ id: string; kind: 'timeline' | 'docs' | 'marks' | 'seals' | 'scale' | 'inn' | 'confront' | 'board'; title: string; prompt: string; requiresEvidence: string[]; finding: string; hints: string[]; events?: Array<{ id: string; text: string }>; spec?: unknown }>;
};

export type NotebookEntry = { ref: Ref; label: string; text: string; who: string };

export type MysterySession = {
  caseId: string;
  asked: string[];
  inspected: string[];
  done: boolean;
  questionsLeft: number;
  notebook: NotebookEntry[];
  /** Server-authoritative puzzle state: puzzle id -> solved. Absent on cases without puzzles. */
  puzzles?: Record<string, boolean>;
  /** Server-owned hint counter for the deduction board (each hint after the first costs points). */
  hintsUsed?: number;
  /** Evidence the player inspected in other campaign cases, as 'caseId:evidenceId'. Set by the route; gates the finale board. */
  seen?: string[];
  /** Balance puzzle anti-guessing: puzzle id -> item ids the player has actually weighed. A final
   *  pick is only evaluated for an item that has been on the scale at least once. Server-owned. */
  weighs?: Record<string, string[]>;
};

export type ScoreBreakdown = {
  verdict: number; verdictMax: number; verdictNote: string;
  reasoning: number; reasoningMax: number;
  reasonPoints: number; contradictionPoints: number;
  evidence: number; evidenceMax: number;
  total: number;
  contradictionsFound: number; contradictionsTotal: number;
  decisiveFound: number; decisiveTotal: number;
  xp: number;
};

export type MysteryReveal = {
  breakdown: ScoreBreakdown;
  verdictCorrect: boolean;
  correctVerdict: PublicChoice;
  correctReason: PublicChoice;
  truth: string;
  proverb: { ar: string; en: string; note: string; sources: string[] };
  explanation: string;
  learned?: string;
  missedLeads: string[];
  genuineContradictions: string[];
  /** Real counts from players who finished this case. Popularity is not correctness. */
  progress?: ProgressInfo;
  community?: { total: number; distribution: Record<string, number>; top: Array<{ user: string; score: number }> };
};

export type ProgressInfo = {
  xp: number; rank: string; nextRank: string | null; into: number; span: number;
  newStamp: string | null; newAchievements: string[]; streak: number;
};
export type HubApi =
  | {
      status: 'ok'; date: string; username: string;
      today: { id: string; title: string; done: boolean; score: number | null };
      archive: Array<{ id: string; title: string; done: boolean; score: number | null }>;
      profile: { xp: number; played: number; solved: number; perfect: number; streak: number; bestStreak: number; bestScore: number };
      rank: { name: string; next: string | null; into: number; span: number };
      stamps: Array<{ id: string; name: string; earned: boolean }>;
      achievements: Array<{ id: string; name: string; desc: string; earned: boolean }>;
      weekly: { total: number; top: Array<{ user: string; score: number }> };
    }
  | { status: 'error'; message: string };

export type MysteryApi =
  | { status: 'ok'; mystery: PublicMystery; session: MysterySession; reveal?: MysteryReveal }
  | { status: 'error'; message: string };
export type PuzzleApi =
  | { status: 'ok'; solved: boolean; message: string; detail?: unknown; session: MysterySession; entry?: NotebookEntry; card?: { id: string; title: string; kind: string; glance: string } }
  | { status: 'error'; message: string };
export type AskApi =
  | { status: 'ok'; session: MysterySession; entry: NotebookEntry }
  | { status: 'error'; message: string };
export type VerdictRequest = {
  verdictId: string;
  reasonId: string;
  support: Ref[];
  contradictions: Array<[Ref, Ref]>;
};
export type VerdictApi =
  | { status: 'ok'; session: MysterySession; reveal: MysteryReveal }
  | { status: 'error'; message: string };
