/**
 * Spoiler-free share text. Pure. Takes only numbers and flags: no culprit, verdict text, evidence or witness data.
 * Ranked and personal modes are labeled differently and only ranked may carry a rank.
 */
export type ShareInput = {
  mode: 'ranked' | 'personal';
  caseNumber: number;
  score: number;
  verdictCorrect: boolean;
  questionsUsed: number;
  questionBudget: number;
  rank?: number;
};
export type ShareOutput = { text: string; lines: string[] };

const int = (n: unknown, lo: number, hi: number): number => {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : lo;
  return Math.min(hi, Math.max(lo, v));
};

export function buildShare(i: ShareInput): ShareOutput {
  const ranked = i.mode === 'ranked';
  const caseNo = int(i.caseNumber, 1, 999999);
  const score = int(i.score, 0, 100);
  const budget = int(i.questionBudget, 0, 999);
  const used = int(i.questionsUsed, 0, budget || 999);
  const lines = [
    `Proverb Verdict - Case #${caseNo} (${ranked ? 'Ranked' : 'Personal practice'})`,
    i.verdictCorrect ? 'Verdict: correct' : 'Verdict: missed',
    `Score: ${score}/100`,
    `Questions: ${used}/${budget}`,
  ];
  if (ranked && typeof i.rank === 'number' && Number.isFinite(i.rank) && i.rank >= 1) lines.push(`Rank: #${int(i.rank, 1, 9999999)}`);
  lines.push(ranked ? 'Can you solve it? No spoilers inside.' : 'Solving it my own way. No spoilers inside.');
  return { text: lines.join('\n'), lines };
}
