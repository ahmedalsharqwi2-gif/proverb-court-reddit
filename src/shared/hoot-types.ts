/** Hoot arc content contract (V5). The content JSON at src/server/mystery/hoot/content.json
 *  is shipped verbatim from the writer's package; both server and client read these types. */

export type HootHintLine = {
  case: string;                    // case id, e.g. "mystery-s1-02"
  where: 'intro' | 'outro';
  line: string;                    // spoken line (always literally true; never names Thorne before the finale)
  expression: string;              // art direction: maps to a Muse Hoot pose
  movement: string;                // art direction: movement note
  replay: string;                  // why the line reads true on replay (documentation, not rendered)
};

export type HootBeat = { n: number; text: string; art: string; animation: string };

export type HootChoiceOption = {
  setsFlag: 'hoot_stay' | 'hoot_time' | 'hoot_part';
  label: string;                   // the player's spoken choice
  epilogue: string;                // ending-card epilogue line for this choice
  changes: string[];               // what the choice affects (documentation)
};

export type HootAchievement = { id: string; name: string; condition: string; flavor: string; engine?: string };
export type HootShareText = { id: string; use: string; text: string }; // spoiler-free: never names Thorne or Hoot's past

export type HootContent = {
  hintLines: HootHintLine[];
  confession: { placement: string; beats: HootBeat[] };
  choice: { id: 'hoot_path'; after: string; exactlyOne: true; options: HootChoiceOption[] };
  endingE5: { key: 'E5'; name: string; requires: string; text: string; variants: Record<string, string>; engine?: string };
  achievements: HootAchievement[];
  shareTexts: HootShareText[];
  assertions: string[];
  consistencyTable: string[][];
};

/** Per-player Hoot state, stored server-side, separate from campaign flags. */
export type HootState = {
  seenHints: string[];             // `${caseId}:${where}` ids, recorded when the overlay is shown unskipped
  choice: string | null;           // hoot_stay | hoot_time | hoot_part, exactly-once
  achievements: string[];          // unlocked achievement ids
};

/** GET /api/campaign/hoot/state response payload. */
export type HootStateApi = HootState & { confessionAvailable: boolean; endingE5Available: boolean };
