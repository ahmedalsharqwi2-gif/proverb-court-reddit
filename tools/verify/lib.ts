// Shared loader for the verification scripts. Read-only on src/.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { MYSTERIES } from '../../src/server/mystery/registry.ts';
import type { MysteryCase } from '../../src/server/mystery/engine.ts';

export const CAMPAIGN_DIR = 'src/server/mystery/campaign';
export type Loaded = { source: string; c: MysteryCase };

/** Registry cases plus any case JSON found under campaign/ (campaign.json itself is skipped). */
export function loadAll(): { cases: Loaded[]; problems: string[] } {
  const cases: Loaded[] = MYSTERIES.map((c) => ({ source: 'registry', c }));
  const problems: string[] = [];
  const seen = new Set(cases.map((x) => x.c.id));
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) { walk(p); continue; }
      if (!f.name.endsWith('.json') || f.name === 'campaign.json') continue;
      try {
        const j = JSON.parse(readFileSync(p, 'utf8'));
        const list = Array.isArray(j) ? j : [j];
        for (const c of list) {
          if (!c || typeof c !== 'object' || !('solution' in c)) { problems.push(`${p}: not a case object`); continue; }
          if (seen.has(c.id)) { continue; } // already counted via registry
          seen.add(c.id); cases.push({ source: p, c: c as MysteryCase });
        }
      } catch (e) { problems.push(`${p}: ${(e as Error).message}`); }
    }
  };
  walk(CAMPAIGN_DIR);
  return { cases, problems };
}
