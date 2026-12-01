/** Client-safe campaign progress shape (stored inside PlayerWorld). No case content here:
 *  answer keys and case files stay server-side. */

export type CampaignCaseResult = { correct: boolean; correctReason: boolean; at: string };

export type CampaignProgress = {
  flags: Record<string, boolean>;            // s1_*_done, seal_*, page_filed/..., key_shared/..., palace_open
  solved: Record<string, CampaignCaseResult>; // caseId -> outcome (a case is solved once; replays do not rescore)
  choices: Record<string, string>;           // choiceId -> setsFlag (exactly one, permanent)
  notesOpened: string[];                     // caseIds whose wisdom note was opened
  endingSeen: string | null;
};

export const emptyCampaign = (): CampaignProgress => ({ flags: {}, solved: {}, choices: {}, notesOpened: [], endingSeen: null });

export function migrateCampaign(raw: unknown): CampaignProgress {
  const b = emptyCampaign();
  if (!raw || typeof raw !== 'object') return b;
  const r = raw as Partial<CampaignProgress>;
  return {
    flags: r.flags && typeof r.flags === 'object' ? { ...r.flags } : {},
    solved: r.solved && typeof r.solved === 'object' ? { ...r.solved } : {},
    choices: r.choices && typeof r.choices === 'object' ? { ...r.choices } : {},
    notesOpened: Array.isArray(r.notesOpened) ? r.notesOpened.filter((x) => typeof x === 'string') : [],
    endingSeen: typeof r.endingSeen === 'string' ? r.endingSeen : null,
  };
}
