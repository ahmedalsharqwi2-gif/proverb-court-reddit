/** Book of Wisdom: builds the per-player BookView from the campaign spec, the case files and the
 *  staged Book content records. Missing pages carry NO text (id + chapter only). The builder is pure:
 *  the same progress always yields the same view. Content records are reviewStatus 'draft' until the
 *  source re-fetch pass; the Season One pages fall back to the case files' provenance-checked wording. */
import { CAMPAIGN, CAMPAIGN_CASES, masteryFor } from './campaign.ts';
import type { CampaignProgress } from '../../shared/campaign-types.ts';
import type { BookPage, BookView, Mastery } from '../../shared/book.ts';
import contentJson from './book/content.json' with { type: 'json' };

export type BookRecord = {
  id: string; caseId: string; originalText: string; originalLanguage: string;
  transliteration: string | null; literalTranslation: string | null; naturalTranslation: string;
  arabicTranslation: string | null; meaning: string; culturalContexts: string[]; themes: string[];
  relatedProverbIds: string[]; sourceUrls: string[]; sourceNote?: string;
  attributionStatus: 'documented' | 'shared-tradition' | 'uncertain';
  reviewStatus: 'draft' | 'reviewed' | 'approved'; contentVersion: number;
  seasonOnePage?: { number: number; title: string } | null;
};
type BookContent = { title: string; note: string; count: number; themes: string[]; records: BookRecord[] };

export const BOOK_CONTENT: BookContent = contentJson as unknown as BookContent;
export const bookRecordFor = (caseId: string): BookRecord | undefined =>
  BOOK_CONTENT.records.find((r) => r.caseId === caseId && r.seasonOnePage);

/** 'Source Name: https://...' -> { title, url }. A bare URL keeps its host as the title. */
export function parseSource(s: string): { title: string; url: string } {
  const i = s.search(/https?:\/\//);
  if (i < 0) return { title: s, url: '' };
  const url = s.slice(i).trim().split(/\s/)[0]!;
  let title = s.slice(0, i).replace(/[:\s]+$/, '').trim();
  if (!title) { try { title = new URL(url).host; } catch { title = 'Source'; } }
  return { title, url };
}

/** Consistency check between the staged content records and the case files.
 *  problems = must fix (different proverb, wrong page, structural mismatch).
 *  warnings = needs a human pass (translation rendering differs, draft status, non-https source).
 *  The Book always shows the case file's translation, matching what the player saw at the reveal. */
export function validateBook(): { problems: string[]; warnings: string[] } {
  const p: string[] = []; const w: string[] = [];
  if (BOOK_CONTENT.count !== BOOK_CONTENT.records.length) p.push(`count says ${BOOK_CONTENT.count}, records has ${BOOK_CONTENT.records.length}`);
  for (const step of CAMPAIGN.order) {
    const c = CAMPAIGN_CASES[step.caseId];
    const rec = bookRecordFor(step.caseId);
    if (!c) { p.push(`page ${step.page.number}: no case file ${step.caseId}`); continue; }
    if (!rec) { p.push(`page ${step.page.number} (${step.caseId}): no content record`); continue; }
    if (rec.seasonOnePage!.number !== step.page.number) p.push(`${step.caseId}: record page number ${rec.seasonOnePage!.number} != campaign ${step.page.number}`);
    if (rec.seasonOnePage!.title !== step.page.title) p.push(`${step.caseId}: record page title differs from campaign.json`);
    if (rec.originalText !== c.proverb.ar) p.push(`${step.caseId}: record originalText differs from case proverb wording`);
    if (rec.naturalTranslation !== c.proverb.en) w.push(`${step.caseId}: record renders the translation differently than the case file (same original; Sanad to pick one)`);
    if (!rec.themes.includes(step.theme)) p.push(`${step.caseId}: record themes ${rec.themes.join('/')} miss campaign theme ${step.theme}`);
    if (rec.reviewStatus !== 'approved') w.push(`${step.caseId}: record reviewStatus is '${rec.reviewStatus}' (source re-fetch pass still open)`);
    for (const u of rec.sourceUrls) if (!/^https:\/\//.test(u)) w.push(`${step.caseId}: non-https source ${u}`);
  }
  return { problems: p, warnings: w };
}

const chapterId = (location: string) => location.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Per-player Book payload. Missing pages: id + chapter only, never any text. */
export function bookViewFor(progress: CampaignProgress): BookView {
  const mastery = new Map<number, Mastery>();
  for (const m of masteryFor(progress)) if (m.state !== 'undiscovered') mastery.set(m.page, m.state);
  const themes = new Set<string>();
  const chapters: BookView['chapters'] = [];
  let recovered = 0;
  for (const step of [...CAMPAIGN.order].sort((a, b) => a.page.number - b.page.number)) {
    const done = progress.solved[step.caseId]?.correct === true;
    let page: BookPage;
    if (!done) {
      page = { id: `page-${step.page.number}`, caseId: '', title: '', status: 'missing', chapter: step.location, theme: '' };
    } else {
      recovered += 1;
      const c = CAMPAIGN_CASES[step.caseId]!;
      const rec = bookRecordFor(step.caseId);
      const res = progress.solved[step.caseId]!;
      themes.add(step.theme);
      page = {
        id: `page-${step.page.number}`, caseId: step.caseId, title: step.page.title, status: 'recovered',
        chapter: step.location, theme: step.theme,
        ...(mastery.has(step.page.number) ? { mastery: mastery.get(step.page.number)! } : {}),
        original: c.proverb.ar,
        language: rec?.originalLanguage ?? '',
        translation: c.proverb.en,
        meaning: rec?.meaning ?? c.proverb.note,
        learned: c.learned,
        context: rec?.culturalContexts.join('; ') ?? '',
        sources: c.proverb.sources.map(parseSource),
        recoveredAt: res.at,
        relatedIds: [],
      };
    }
    const ch = chapters.find((x) => x.id === chapterId(step.location));
    if (ch) ch.pages.push(page);
    else chapters.push({ id: chapterId(step.location), name: step.location, pages: [page] });
  }
  return { chapters, themes: [...themes].sort(), progress: { recovered, total: CAMPAIGN.order.length } };
}
