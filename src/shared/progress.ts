/** Progression rules shared by server (authoritative) and client (display). No pay-to-win, no timers, no loot boxes. */
export const RANKS = [
  { id: 'trainee', name: 'Court Trainee', xp: 0 },
  { id: 'junior', name: 'Junior Investigator', xp: 100 },
  { id: 'senior', name: 'Senior Investigator', xp: 300 },
  { id: 'judge', name: 'Court Judge', xp: 600 },
  { id: 'cultural', name: 'Cultural Judge', xp: 1000 },
  { id: 'high', name: 'High Judge', xp: 1600 },
  { id: 'legend', name: 'Legend of Justice', xp: 2500 },
] as const;

export type Profile = {
  xp: number; played: number; solved: number; perfect: number;
  streak: number; bestStreak: number; lastDay: string;
  stamps: string[]; achievements: string[]; bestScore: number;
};
export const emptyProfile = (): Profile => ({ xp: 0, played: 0, solved: 0, perfect: 0, streak: 0, bestStreak: 0, lastDay: '', stamps: [], achievements: [], bestScore: 0 });

export function rankFor(xp: number): { rank: (typeof RANKS)[number]; next: (typeof RANKS)[number] | null; into: number; span: number } {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k]!.xp) i = k;
  const rank = RANKS[i]!; const next = RANKS[i + 1] ?? null;
  return { rank, next, into: xp - rank.xp, span: next ? next.xp - rank.xp : 1 };
}

export const ACHIEVEMENTS: Array<{ id: string; name: string; desc: string }> = [
  { id: 'first-case', name: 'First Case', desc: 'Deliver your first verdict.' },
  { id: 'sharp-eye', name: 'Sharp Eye', desc: 'Spot both clashes in a case.' },
  { id: 'clean-sheet', name: 'Clean Sheet', desc: 'Score 100 on a case.' },
  { id: 'economy', name: 'Economy of Questions', desc: 'Solve a case with a score of 90+ using at most 4 questions.' },
  { id: 'three-days', name: 'Regular', desc: 'Play on three days in a row.' },
];

export type Delivered = { total: number; verdictCorrect: boolean; contradictionsFound: number; contradictionsTotal: number; questionsUsed: number; stamp: string };

/** Pure: apply one delivered case to a profile. `day` is a UTC date string YYYY-MM-DD. */
export function applyDelivery(p: Profile, d: Delivered, day: string): { profile: Profile; newAchievements: string[]; newStamp: string | null } {
  const prev = Date.parse(p.lastDay + 'T00:00:00Z'); const cur = Date.parse(day + 'T00:00:00Z');
  const diff = p.lastDay ? Math.round((cur - prev) / 86400000) : NaN;
  const streak = p.lastDay === day ? p.streak : diff === 1 ? p.streak + 1 : 1;
  const next: Profile = {
    ...p, xp: p.xp + d.total, played: p.played + 1, solved: p.solved + (d.verdictCorrect ? 1 : 0),
    perfect: p.perfect + (d.total === 100 ? 1 : 0), streak, bestStreak: Math.max(p.bestStreak, streak), lastDay: day,
    bestScore: Math.max(p.bestScore, d.total), stamps: [...p.stamps], achievements: [...p.achievements],
  };
  let newStamp: string | null = null;
  if (d.verdictCorrect && d.stamp && !next.stamps.includes(d.stamp)) { next.stamps.push(d.stamp); newStamp = d.stamp; }
  const earned: string[] = [];
  const give = (id: string, ok: boolean) => { if (ok && !next.achievements.includes(id)) { next.achievements.push(id); earned.push(id); } };
  give('first-case', true);
  give('sharp-eye', d.contradictionsTotal > 0 && d.contradictionsFound === d.contradictionsTotal);
  give('clean-sheet', d.total === 100);
  give('economy', d.total >= 90 && d.questionsUsed <= 4);
  give('three-days', streak >= 3);
  return { profile: next, newAchievements: earned, newStamp };
}

/** Visible progress toward a profile achievement, or null when it is a single yes/no event.
 *  These requirements are public (shown in the description), so showing progress exposes nothing hidden. */
export function achievementProgress(id: string, p: { played: number; perfect: number; streak: number }): { have: number; need: number } | null {
  if (id === 'first-case') return { have: Math.min(p.played, 1), need: 1 };
  if (id === 'clean-sheet') return { have: Math.min(p.perfect, 1), need: 1 };
  if (id === 'three-days') return { have: Math.min(p.streak, 3), need: 3 };
  return null;
}
