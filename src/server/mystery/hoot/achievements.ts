/** Secret Hoot achievements and ending E5 (V5).
 *  Pure evaluation over the fixed HootState store shape plus CampaignProgress:
 *  no engine changes and no new persisted fields. content.json stays the single
 *  source for achievement names, conditions, flavor text and the E5 script; the
 *  client never ships a locked achievement's name or flavor (server sends the
 *  full record only on unlock), so The Pupil's Name stays secret until earned.
 *
 *  Two conditions are moment-based and are granted only by their trigger, never
 *  by a later snapshot re-check:
 *  - the-pupils-name: granted when the case 3 intro line is recorded again (a
 *    replay hearing) after case 7 is solved. A snapshot cannot tell when the
 *    second hearing happened, so it never grants this one.
 *  - no-fond-verdicts: granted by the finale-correct trigger reporting that the
 *    correct verdict was the player's first finale attempt.
 */
import contentJson from './content.json' with { type: 'json' };
import campaignJson from '../campaign/campaign.json' with { type: 'json' };
import type { HootAchievement, HootContent, HootState } from '../../../shared/hoot-types.ts';
import type { CampaignProgress } from '../../../shared/campaign-types.ts';

const CONTENT = contentJson as unknown as HootContent;
const ORDER = (campaignJson as unknown as { order: Array<{ n: number; caseId: string; seal: string }>; endings: Array<{ key: string }> }).order;
const ENDING_KEYS = (campaignJson as unknown as { endings: Array<{ key: string }> }).endings.map((e) => e.key);

/** The six secret achievements, in content order. */
export const HOOT_ACHIEVEMENTS: readonly HootAchievement[] = CONTENT.achievements;

/** All 14 hint ids (`${caseId}:${where}`), in content order. A hint is in
 *  HootState.seenHints only when its overlay was shown unskipped. */
export const HINT_IDS: readonly string[] = CONTENT.hintLines.map((h) => `${h.case}:${h.where}`);

/** seal_1..seal_8 in campaign order. The palace gate counts only seal_1..seal_7;
 *  this is the all-8 counter that A Friend's Eye and ending E5 need. */
export const SEAL_IDS: readonly string[] = ORDER.map((s) => s.seal);

export const FINALE_CASE_ID: string = ORDER[ORDER.length - 1]!.caseId;
const CASE3_CASE_ID: string = ORDER.find((s) => s.n === 3)!.caseId;
const CASE7_CASE_ID: string = ORDER.find((s) => s.n === 7)!.caseId;
/** The case 3 intro line is the pupil line; hearing it again after case 7 is The Pupil's Name. */
export const PUPIL_HINT_ID = `${CASE3_CASE_ID}:intro`;

/** What prompted evaluation. Snapshot re-checks state-based conditions only. */
export type HootTrigger =
  | { kind: 'snapshot' }
  | { kind: 'hint-seen'; id: string } // a hint overlay was shown unskipped and already recorded in seenHints
  | { kind: 'choice-made' } // the hoot_path choice was just saved
  | { kind: 'finale-correct'; firstAttempt: boolean }; // the correct finale verdict just landed

export type HootEvalResult = {
  state: HootState; // unchanged (same reference) when nothing new unlocked
  unlocked: HootAchievement[]; // full records: safe to send to the client
};

const count = (xs: readonly string[], x: string): number => xs.reduce((n, y) => n + (y === x ? 1 : 0), 0);

/** All eight Seal Marks, seal_8 included. */
export const allSealsFound = (c: CampaignProgress): boolean => SEAL_IDS.every((s) => Boolean(c.flags[s]));
/** The finale (case 8) solved with the correct verdict. */
export const finaleSolved = (c: CampaignProgress): boolean => Boolean(c.solved[FINALE_CASE_ID]?.correct);

/** Evaluate every condition and grant what is newly earned. Idempotent. */
export function evaluateHootAchievements(
  hoot: HootState,
  campaign: CampaignProgress,
  trigger: HootTrigger = { kind: 'snapshot' },
): HootEvalResult {
  const earned = new Set(hoot.achievements);
  const unlocked: HootAchievement[] = [];
  const give = (id: string, ok: boolean): void => {
    if (!ok || earned.has(id)) return;
    const spec = HOOT_ACHIEVEMENTS.find((a) => a.id === id);
    if (!spec) return;
    earned.add(id);
    unlocked.push(spec);
  };

  give('plain-words', HINT_IDS.every((id) => hoot.seenHints.includes(id)));
  give(
    'the-pupils-name',
    trigger.kind === 'hint-seen'
      && trigger.id === PUPIL_HINT_ID
      && count(hoot.seenHints, PUPIL_HINT_ID) >= 2
      && Boolean(campaign.solved[CASE7_CASE_ID]?.correct),
  );
  give('second-perch', hoot.choice === 'hoot_stay');
  give('time-is-a-gentleman', hoot.choice === 'hoot_time' && finaleSolved(campaign));
  give('a-friends-eye', hoot.choice === 'hoot_stay' && allSealsFound(campaign));
  give('no-fond-verdicts', trigger.kind === 'finale-correct' && trigger.firstAttempt);

  if (!unlocked.length) return { state: hoot, unlocked };
  return { state: { ...hoot, achievements: [...hoot.achievements, ...unlocked.map((a) => a.id)] }, unlocked };
}

/** Client-safe collection payload: locked entries carry no name or flavor. */
export type HootAchievementView =
  | { id: string; unlocked: true; name: string; flavor: string }
  | { id: string; unlocked: false };

export function achievementViews(unlockedIds: readonly string[]): HootAchievementView[] {
  return HOOT_ACHIEVEMENTS.map((a, i) =>
    unlockedIds.includes(a.id)
      ? { id: a.id, unlocked: true, name: a.name, flavor: a.flavor }
      // Locked ids are opaque: a real id (the-pupils-name) would itself be a spoiler.
      : { id: `locked-${i + 1}`, unlocked: false },
  );
}

/** E5 The Unwritten Page: an epilogue slot after any of E1 to E4, needing all 8
 *  Seal Marks (seal_8 included) and a made hoot_path choice. */
export const isEndingE5Available = (hoot: HootState, campaign: CampaignProgress): boolean =>
  Boolean(campaign.endingSeen && ENDING_KEYS.includes(campaign.endingSeen))
  && allSealsFound(campaign)
  && hoot.choice !== null;

export type HootEndingE5 = {
  key: 'E5';
  name: string;
  text: string;
  variant: string; // the hoot_path flag the player chose
  variantLine: string;
};

/** The E5 card keyed by the player's hoot_path choice, or null when no variant applies. */
export function endingE5For(hoot: HootState): HootEndingE5 | null {
  if (!hoot.choice) return null;
  const variantLine = CONTENT.endingE5.variants[hoot.choice];
  if (!variantLine) return null;
  return { key: 'E5', name: CONTENT.endingE5.name, text: CONTENT.endingE5.text, variant: hoot.choice, variantLine };
}
