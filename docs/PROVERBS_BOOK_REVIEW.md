# Proverbs / Book of Wisdom Integration Review (Season One)

Reviewed against `src/server/mystery/book/content.json`, `src/server/mystery/campaign/*.json` and `src/server/mystery/hoot/content.json` (commit 5f7d97c). Cross-checked after the full live playthrough of all 8 cases on r/proverb_verdict_dev (build 0.1.2), where all 8 pages displayed in the Book of Wisdom 8/8.

## 1. Page-to-case mapping: 8/8 MATCH

| Page | Title | Language | Proverb (original) | Case | Attribution | Sources |
|---|---|---|---|---|---|---|
| 1 | The Page of the Market Cry | Finnish | ei auta itku markkinoilla | mystery-122 | shared-tradition | 2 URLs |
| 2 | The Page of the Late Hour | Italian | Il tempo è galantuomo | mystery-s1-02 | shared-tradition | 2 URLs |
| 3 | The Page of the Unseen Inside | Korean | 열 길 물속은 알아도 한 길 사람 속은 모른다 | mystery-s1-03 | shared-tradition | 2 URLs |
| 4 | The Page of the Thin Boards | Japanese | 壁に耳あり障子に目あり | mystery-s1-04 | shared-tradition | 2 URLs |
| 5 | The Page of the Closest Hand | Swahili | Siri ya mtungi aijuaye kata | mystery-s1-05 | uncertain | 2 URLs |
| 6 | The Page of the Moved Stones | Portuguese | quem tudo quer, tudo perde | mystery-117 | shared-tradition | 2 URLs |
| 7 | The Page of the Lasting Mark | Russian | Что написано пером, того не вырубишь топором | mystery-s1-07 | documented | 2 URLs |
| 8 | The Page of the Surfacing | Spanish | La verdad, como el aceite, quedan encima siempre | mystery-s1-08 | shared-tradition | 2 URLs |

Each case file's own proverb text is byte-identical to its Book page's originalText (verified programmatically, 8/8).

## 2. Content-rule compliance

- Book `note` declares: fictional storytelling device only, never presented as a real artifact; pages are drafts (reviewStatus `draft`) built only from delivered provenance CSVs and Season One case sources; no origin, quote or translation invented; no Arabic translations included (`arabicTranslation: null`, `arabicNote: "No Arabic translation provided; none verified."`). Campaign `book.rule` repeats the fictional-device rule. COMPLIANT.
- Attribution statuses are honest: 6 shared-tradition, 1 uncertain (page 5), 1 documented (page 7). No invented origins. COMPLIANT.
- Each page carries 2 real source URLs (dictionary/proverb references). COMPLIANT with the no-invented-sources rule.

## 3. Mechanic integration

Each case's `mechanic.kind` implements its proverb as gameplay: c2 wait-and-compare (time/records line up), c3 inner-vs-outer (manner vs truth), c4 overheard (walls have ears), c5 closest-hand (insider knowledge), c7 record-outlasts-denial (written vs spoken), c8 surfacing (truth rises). Cases 1 and 6 teach via `learned` + puzzle design (weighing/seals) rather than a named `mechanic` block. All kinds matched their case behavior during the live playthrough.

## 4. wisdomNote integration (cases 4, 5, 7, 8)

- c4 theme `prudence` fromPages [1]: page 1 themes include `prudence`. CONSISTENT.
- c5 theme `trust` fromPages [3]: page 3 themes include `trust`. CONSISTENT.
- c7 theme `consequences` fromPages [2, 6]: page 2 themes include `consequences`; page 6 is a story callback (greed). CONSISTENT.
- c8 theme `honesty` fromPages [3, 6, 7]: NONE of pages 3/6/7 carries the `honesty` theme (only page 8 itself does). The note text reads correctly as a story callback, so this is a cosmetic label mismatch, not a content error. MINOR - flag for a later copy pass; no player-facing breakage observed live.
- Campaign-level rule holds: wisdomNotes are conceptual reminders, never evidence, never affect the solution. Verified live: no wisdomNote text appeared in any evidence/clash list.

## 5. Hoot / Book delivery

- Pages unlock only after their case is solved; spoiler-bearing Hoot content (confession, ending E5, replay notes) is gated in `hoot/content.json` and passed the hoot-consistency verifier. Verified live: page 8 note appeared only after case 8 solved; confession appeared only inside the epilogue; E5 card appeared only after E1 with all 8 seals + hoot_path set.
- Endings E1-E4 are flag-gated (page_disposition x key_disposition, all require verdict thorne); E5 requires all pages + hoot_path. All verified live (E1 "The Open Ledger" + E5 "The Unwritten Page").

## Verdict

Integration is coherent and content-rule compliant. One cosmetic theme-label mismatch (c8 wisdomNote) logged for a future copy pass; no functional or compliance issue blocks the freeze candidate.
