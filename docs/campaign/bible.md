# Daily Verdict Season One: The Secrets of the Old City (story bible, revision 3)

**TODAY** = works on the engine as built. **NEEDS** = engine work the integrator has accepted for the campaign build.

## Engine status
- Each case as a standalone case with objects, witnesses, desk and verdict: TODAY
- Hotspots on painted objects (Library, Old District, Court, Palace, Harbor and Inn lists; every evidence card in cases 2 and 4 now carries a hotspot from the integrator's painted lists): TODAY as touchable objects in the existing scene; the case JSON carries a hotspot string per evidence card
- Campaign folder, case order, requires/sets flags, palace gate at 4 seals, endings lookup by flag set (campaign.json): NEEDS: campaign runner
- Two real choices (cases 3 and 5) that set flags: NEEDS: choice step and saved flags
- when:[flag] filtering of evidence and witness answers (cases 7, 8): NEEDS: when filter
- Optional Seal Mark cards that set seal_N flags: NEEDS: optional card plus flag write
- Fragment-ordering puzzle with move up/down (case 3): NEEDS: order puzzle block
- Keyed cipher table and text answer checked server-side (case 5): NEEDS: cipher block and server check
- Other districts as separate scenes: NEEDS (future). District names are story labels today.
- Narrative branching beyond the flag filter, per-sub boards, point-and-click scenes: NOT built and not required by this bible
- Book page and theme fields on every campaign case and in campaign.json (page, theme, themes, book, mastery, wisdomNotes, honestHoot): TODAY as data fields in the delivered JSON
- The Book of Wisdom as an interactive illustrated object (page turning, missing-page silhouettes, recovery animation, chapter/theme collections, search): NEEDS: book UI
- Wisdom notes shown in a notes panel (cases 4, 5, 7, 8): NEEDS: notes panel. The note text is already in each case JSON as wisdomNote
- Mastery state storage (Undiscovered, Discovered, Understood, Applied): NEEDS: mastery state storage

## Premise
You are a trainee judge in the Old City. Hoot, an owl who perches in the Courthouse rafters, is your guide. Eight cases look unrelated: a heavy bale, a late order, a pasted sheet, a missing case. Each one is a small fraud that changes a record, and together they are one plan to rewrite the Founding Ledger, the city's record of who holds the tolls, the stores and the boundary stones. Hoot also carries the Book of Wisdom, an ancient book whose pages are scattered across the city. Every case recovers one page: a real, sourced proverb whose principle the case plays out. The Book is a fictional storytelling device and is never presented as a real artifact.

## The Book of Wisdom

A fictional storytelling device only. It is never presented as a real artifact. Each case recovers one page. Page content comes from the Book content file and uses only sourced meanings.

Content file: book-of-wisdom-pages.json: 43 draft records (the 37 delivered proverbs 101-140 plus the six new Season One proverbs), built only from the delivered provenance CSVs and the case sources. No invented origins, quotes or Arabic translations.

| Page | Title | Case | Theme |
|---|---|---|---|
| 1 | The Page of the Market Cry | mystery-122 | responsibility |
| 2 | The Page of the Late Hour | mystery-s1-02 | patience |
| 3 | The Page of the Unseen Inside | mystery-s1-03 | appearance-vs-reality |
| 4 | The Page of the Thin Boards | mystery-s1-04 | prudence |
| 5 | The Page of the Closest Hand | mystery-s1-05 | trust |
| 6 | The Page of the Moved Stones | mystery-117 | greed |
| 7 | The Page of the Lasting Mark | mystery-s1-07 | consequences |
| 8 | The Page of the Surfacing | mystery-s1-08 | honesty |

### Mastery
States: Undiscovered, Discovered, Understood, Applied.
- **Discovered**: The case for the page is started and its page is recovered (the case is opened). Cases are completed to recover; a page is recovered when the case is solved.
- **Understood**: The case is solved with the correct verdict and the correct reason.
- **Applied**: Later in the campaign the player solves a case that shares the page's theme (primary or secondary), with the correct verdict, after opening that case's wisdom note. Reflects an actual action, never a timer.
Discovered = page recovered. Understood = solved with the correct verdict. Applied = principle used in a later same-theme case. NEEDS: mastery state storage.

### Wisdom notes (cases 4, 5, 7, 8)
Cases 4, 5, 7 and 8 carry a wisdomNote: a short conceptual reminder that points to earlier pages. It is NOT evidence and never affects the solution.
- **mystery-s1-04** (theme prudence, from pages 1): Earlier page, the Market Cry: a loud claim without proof does not move a deal. Here, think about what was said aloud and who could have heard it, then look for what can be proved.
- **mystery-s1-05** (theme trust, from pages 3): Earlier page, the Unseen Inside: how a person seems tells you little about their reasons. Here, weigh who can read the work, and who you let hold the key.
- **mystery-s1-07** (theme consequences, from pages 2, 6): Earlier pages, the Late Hour and the Moved Stones: hours keep their order, and overreach has a price. Here, a record keeps what was done, whatever is said about it afterward.
- **mystery-s1-08** (theme honesty, from pages 3, 6, 7): Earlier pages, the Unseen Inside, the Moved Stones and the Lasting Mark: what seems settled can be redone, whoever wants everything may lose it, and what is recorded stays. Here, ask which records still agree.

### Hoot
Hoot is honest by default. The Ledger Wright is the human character Magistrate Aurelian Thorne. Any Hoot twist stays unresolved and is not written into any case.

## Hidden truth (team only)
The Ledger Wright is Magistrate Aurelian Thorne, the trainee's own sponsor. He owes the Palace steward's house a large sum that would be cleared if the tolls and the Palace stores passed to the Palace. The Ledger says they are the city's common charge, so he pays two Courthouse copy-office hands, Edmund Pryce and Ambrose Fenn, from his private purse to change the records around it. Every change is marked with a tiny pricked star from a nicked punch engraved A.T. A trainee who spots the stars sees the plan; one who does not still solves every case.

Hoot twist: HELD pending Ahmed's answer: that Hoot once guided Thorne. Nothing in cases 2 to 8 depends on it. Hoot is a neutral guide. If approved, add only Hoot hint lines at the case intros and outros, with no change to any case JSON.

## Eight cases
| # | ID | Source | Location | Page | Theme | Requires | Sets |
|---|---|---|---|---|---|---|---|
| 1 | mystery-122 | REUSED: The Heavy Bales (Finnish: crying does not help at the market) | Bazaar | 1 The Page of the Market Cry | responsibility | - | s1_bazaar_done |
| 2 | mystery-s1-02 | NEW: The Order After the Tide (Italian: il tempo è galantuomo) | Harbor | 2 The Page of the Late Hour | patience | s1_bazaar_done | s1_harbor_done |
| 3 | mystery-s1-03 | NEW: The Pasted Sheet (Korean: you can fathom deep water, but not a person's heart) | Library | 3 The Page of the Unseen Inside | appearance-vs-reality | s1_bazaar_done | s1_library_done |
| 4 | mystery-s1-04 | NEW: The Grey Case (Japanese: walls have ears, screens have eyes) | Inn | 4 The Page of the Thin Boards | prudence | s1_harbor_done, s1_library_done | s1_inn_done |
| 5 | mystery-s1-05 | NEW: The Cooper's Carved Line (Swahili: the secret of the jar is known by the ladle) | Old District | 5 The Page of the Closest Hand | trust | s1_inn_done | s1_oldtown_done |
| 6 | mystery-117 | REUSED: The Flipped Stones (Portuguese: whoever wants everything loses everything) | Old District to Palace gate | 6 The Page of the Moved Stones | greed | s1_oldtown_done | s1_stones_done |
| 7 | mystery-s1-07 | NEW: Two Hands, One Name (Russian: what is written with a pen cannot be cut out with an axe) | Courthouse | 7 The Page of the Lasting Mark | consequences | s1_stones_done | s1_courthouse_done |
| 8 | mystery-s1-08 | NEW: The Founding Ledger (Spanish: truth, like oil, stays on top) | Palace district | 8 The Page of the Surfacing | honesty | s1_courthouse_done, palace_open | s1_palace_done |

### Case 1: REUSED: The Heavy Bales (Finnish: crying does not help at the market) (Bazaar)
- Page 1: The Page of the Market Cry. Theme: responsibility (responsibility, prudence).
- Role: Tutorial. A wool stall's scale is rigged with a leaded weight. Seal Mark: pricked star under the scale pan (card seal1, optional).
- Engine: TODAY as delivered. Only a campaign field and one optional card added.
- Puzzles:
  - hidden objects: touch the stall's objects to find the drilled weight, because the proof is physical
  - contradictions: the stall keeper's claim against the weights and the receipt
  - presenting evidence to witnesses: show the keeper the receipt
  - final verdict: 3-step verdict

### Case 2: NEW: The Order After the Tide (Italian: il tempo è galantuomo) (Harbor)
- Page 2: The Page of the Late Hour. Theme: patience (patience, consequences).
- Role: Forty sacks of salt are removed on the night tide and papered afterward. Culprit Pryce. First sign that Courthouse hands move city stores. Seal card seal2.
- Engine: TODAY (timeline as pinned cards and strings). A real timeline tool is a nice-to-have.
- Puzzles:
  - timeline: tide, gate log, order and slip put in order; the order's date is impossible against the tide
  - contradictions: two clashes with Pryce
  - presenting evidence to witnesses: gate log and slip shown to Pryce
  - final verdict: 3-step verdict
- Proverb mechanic (wait-and-compare): The case rewards waiting for the records to line up: the order, the tide and the gate log each hold a fixed hour, and the answer appears when they are set in order. A hurried accusation of the bargewoman is refuted by her toll pass.. Engine: TODAY (timeline on the deduction desk as pinned cards)

### Case 3: NEW: The Pasted Sheet (Korean: you can fathom deep water, but not a person's heart) (Library)
- Page 3: The Page of the Unseen Inside. Theme: appearance-vs-reality (appearance-vs-reality, trust).
- Role: A sheet of the Weights scroll was replaced. The old words made the tolls the city's common charge. Culprit Fenn. Names the plan's goal. CHOICE: file the pieces with the Courthouse (page_filed) or keep them in the Library (page_held). Seal card seal3.
- Engine: TODAY as cards. NEEDS: order puzzle block; NEEDS: choice step.
- Puzzles:
  - torn-document reconstruction: order three torn pieces into the old sentence; it proves what was removed
  - signature comparison: paper marks compared between the new sheet and the Courthouse stores slip
  - contradictions: two clashes with Fenn
  - evidence board: slips, tally card, stock and stores slip together
  - final verdict: 3-step verdict
- Proverb mechanic (inner-vs-outer): The most open-seeming witness is not cleared by manner. The player must separate what each person shows (a calm answer) from what the records show (slips, stock, issue slip). No suspect is guilty because of how they speak.. Engine: TODAY

### Case 4: NEW: The Grey Case (Japanese: walls have ears, screens have eyes) (Inn)
- Page 4: The Page of the Thin Boards. Theme: prudence (prudence, deception).
- Role: A letter case from the Palace steward's house is taken from a locked room. Dunn, a Courthouse errand-runner, took it on an order signed E.P. Links Pryce to the steward's letter. Seal card seal4.
- Engine: TODAY. Combination lock is not used in this case.
- Puzzles:
  - presenting evidence to witnesses: the key slate and the grate note shown to Dunn
  - timeline: who held which key at which bell
  - contradictions: two clashes with Dunn
  - hidden objects: the note in the grate and the tallow on the case
  - final verdict: 3-step verdict
- Proverb mechanic (overheard): Ask Mara what carries between the rooms and the boards card makes sense: what was said aloud in Room 6 reached Room 7. The proverb is the motive for the theft and the way the thief learned what to take.. Engine: TODAY (a conceptual unlock, no gating): the question mara-boards is the natural first question, and the boards card is optional supporting evidence
- Wisdom note (conceptual, not evidence): Earlier page, the Market Cry: a loud claim without proof does not move a deal. Here, think about what was said aloud and who could have heard it, then look for what can be proved.

### Case 5: NEW: The Cooper's Carved Line (Swahili: the secret of the jar is known by the ladle) (Old District)
- Page 5: The Page of the Closest Hand. Theme: trust (trust, responsibility).
- Role: Eight barrels leave the cooper's yard unpaid. The line carved on his door, decoded, reads EIGHT BARRELS UNPAID. Dunn again. CHOICE: share the cipher table with the Courthouse (key_shared) or leave it with the cooper (key_kept). Seal card seal5.
- Engine: NEEDS: cipher block and server check; NEEDS: choice step. Otherwise TODAY.
- Puzzles:
  - decoding: a keyed table turns the carved signs into words; the answer is typed and checked server-side
  - hidden objects: the table is a slate hidden in the dye pots
  - contradictions: Dunn against the watch slate and the decoded line
  - final verdict: 3-step verdict
- Proverb mechanic (closest-hand): Only the one who works with the jar knows what is in it. The cooper's table is hidden among his own dye pots, so the player finds the key by going to the work, then decodes the line.. Engine: NEEDS: cipher block and server check. Optional cipher.requiresEvidence = key (table shown after the pots hotspot is inspected; if the integrator prefers, show it always)
- Wisdom note (conceptual, not evidence): Earlier page, the Unseen Inside: how a person seems tells you little about their reasons. Here, weigh who can read the work, and who you let hold the key.

### Case 6: REUSED: The Flipped Stones (Portuguese: whoever wants everything loses everything) (Old District to Palace gate)
- Page 6: The Page of the Moved Stones. Theme: greed (greed, consequences).
- Role: Moved boundary stones show what overreach costs and open the way to the Palace. Seal card seal6 (optional, added).
- Engine: TODAY as delivered. Only a campaign field and one optional card added. No when items.
- Puzzles:
  - hidden objects: find the stones' marks and boots
  - contradictions: a cousin's claim against the stones
  - presenting evidence to witnesses: show the stones to the cousin
  - final verdict: 3-step verdict

### Case 7: NEW: Two Hands, One Name (Russian: what is written with a pen cannot be cut out with an axe) (Courthouse)
- Page 7: The Page of the Lasting Mark. Theme: consequences (consequences, deception, appearance-vs-reality).
- Role: Two orders carry Halloway's name; one is forged. Pryce signed for him. Clears Halloway. Palace opens when 4 or more seals are found. Seal card seal7. Variants by page_filed / page_held and key_shared / key_kept.
- Engine: TODAY as cards. NEEDS: when filter; NEEDS: flags.
- Puzzles:
  - signature comparison: three genuine signatures against the forged order and Pryce's copies; only the stroke habits separate them
  - contradictions: Pryce against the roster and the ink book
  - presenting evidence to witnesses: show Halloway the order
  - evidence board: the season's records
  - final verdict: 3-step verdict
- Proverb mechanic (record-outlasts-denial): A spoken denial is weighed against a written record. Every contradiction in this case pairs what Pryce says with a hour, an ink or a stroke habit that stays on paper.. Engine: TODAY as cards. NEEDS (optional): reason weighting so written records outrank spoken answers
- Wisdom note (conceptual, not evidence): Earlier pages, the Late Hour and the Moved Stones: hours keep their order, and overreach has a price. Here, a record keeps what was done, whatever is said about it afterward.

### Case 8: NEW: The Founding Ledger (Spanish: truth, like oil, stays on top) (Palace district)
- Page 8: The Page of the Surfacing. Theme: honesty (honesty, greed, consequences, appearance-vs-reality).
- Role: Finale. Thorne is the Wright. Four endings, keyed by the correct verdict plus the two choice flags. Seal card seal8 (bonus).
- Engine: TODAY as a standalone case. NEEDS: palace gate, when filter, endings lookup.
- Puzzles:
  - evidence board: every earlier record pinned
  - timeline: the season's record changes in order
  - presenting evidence to witnesses: debt note and payments shown to Thorne
  - contradictions: Thorne against the note and the audit
  - final verdict: 3-step verdict
- Proverb mechanic (surfacing): Every wrong verdict sinks under a specific record, and the right one stays on top because the debt note, the payments and the requisition all point at one purse. The evidence board pins the season's records so shared marks surface.. Engine: TODAY as a standalone case. NEEDS: seal tracking for the full payoff
- Wisdom note (conceptual, not evidence): Earlier pages, the Unseen Inside, the Moved Stones and the Lasting Mark: what seems settled can be redone, whoever wants everything may lose it, and what is recorded stays. Here, ask which records still agree.

## Cast
- **Hoot** (Owl guide): Neutral for now. Intros, hints and outros only.
- **Magistrate Aurelian Thorne** (Sponsor judge; the Ledger Wright): Named in case 8 only as a witness. Hidden motive: clear his debt by changing the Ledger. Tell: initials A.T. on the punch.
- **Registrar Corin Halloway** (Head of the Courthouse records office): Cases 7, 8. Looks like the villain because his office stamps everything; in truth he led the audit. Hidden motive: catch the forger. Case 7 clears his name.
- **Edmund Pryce** (Courthouse clerk, Thorne's agent): Cases 2 (culprit), 4 (the E.P. on a note), 7 (culprit), 8. Hidden motive: owes Thorne for a cleared debt.
- **Ambrose Fenn** (Courthouse copyist, Thorne's agent): Case 3 (culprit), 7, 8. Believes the change is a tidy-up.
- **Garrick Dunn** (Courthouse errand-runner): Case 4 (culprit), case 5 (culprit). The D. in the note. Carries the Wright's errands.
- **Selene Arkwright** (Head librarian): Case 3. Keeps the rebuilt sheet if the player holds it (page_held).
- **Isolde Marr** (Palace steward): Case 8. Refused Thorne's offer in writing and reported the change.
- **Teodor Brask, Lena Voss, Joss (Harbor); Ilsa Moren, Caleb Rudd (Library); Mara and Davin Quill, Tobias Wren (Inn); Fabian Stave, Tamsin Hale, Mira Quay (Old District); Mina Tarn (Courthouse)** (Local witnesses): Each has a role in one case and an honest reason to be there.

## Locations
- **Bazaar**: Teaches touchable evidence; small frauds hide in daily trade. Case 1.
- **Harbor**: Holds the movement records. Teaches timelines. Case 2. Hotspots: mooring bollard with coiled rope (front left), second bollard (mid-quay), lateen-sailed boat (left, moored), second sailboat with raised sails (center), stacked wooden crates (right), wooden barrel with coiled rope (front right), canvas tarp over crates, large red-lidded jar, clay amphorae by the archway, hanging brass lantern under the awning, canvas awning, stone arcade building, lighthouse across the water, setting sun, distant city walls and palms, mooring ropes.
- **Library**: Holds the record copies and the means to rebuild a damaged page. Case 3. Hotspots: writing desk with scroll and lantern, ladder shelf, small chest, crate of rolled scrolls, armillary globe, cat statue, scroll bundle on the low pedestal.
- **Inn**: The gossip exchange. Teaches what people say they heard against what the records show. Case 4. Hotspots: stone fireplace with fire, fire irons, wooden mantel with brass jugs, plate and bowls, potted plant on the mantel, painted papyrus panel above the mantel, large pierced-brass hanging lantern (center), two small hanging lanterns (right), wall sconces, wooden staircase, upper gallery balustrade, tapestries over the balcony rail (red, blue), night window with palm, painted wooden columns, wooden tables (left, center, right), benches and a stool, woven table runners, pottery shelves with jugs and amphorae, large storage jar by the stairs, potted palm by the stairs, candle lantern on the right table, pitcher and bowl on the foreground table, floor rugs, stone flag floor.
- **Old District**: Private trade and coded tallies. Teaches decoding. Cases 5 and 6. Hotspots: stone well and bucket, pots, carved door, hanging cloths, street archway.
- **Courthouse**: Where records are stamped. Teaches signature comparison and custody. Case 7. Hotspots: judge's bench with scales, witness stand, floor star medallion, bird statues with torches.
- **Palace district**: Unlocked at 4 Seal Marks. Holds the Founding Ledger. Finale. Hotspots: gold gates, sphinx statue, lily pool, lantern bench.

## Evidence web and Seal Marks
One optional evidence card per case (seal1 to seal8). Each is a pricked star that does not change any solution. Setting a seal flag is NEEDS: optional card plus flag write. The Palace opens at 4 of seal_1 to seal_7 (palaceGate in campaign.json).

## Choices and consequences
- **page_disposition** after mystery-s1-03: page_filed: file the pieces with the Courthouse / page_held: keep them in Library custody
  - Case 7: halloway-page-f / certcopy (filed) or halloway-page-h / custody (held). Halloway greets a filed page with thanks and a held page with a stiff note.
  - Case 8: oldwords-f and marr-page-f, or oldwords-h and marr-page-h. Same old sentence in both, different custody and different words from Marr.
- **key_disposition** after mystery-s1-05: key_shared: share the cipher table with the Courthouse / key_kept: leave it with the cooper
  - Case 7: decoded copy and tarn-key-s (shared) or the cooper's signed statement and tarn-key-k (kept).
  - Case 8: halloway-key-s or halloway-key-k. Decisive facts are never behind a flag.

## Routes (flag pairs)
- **Official** (page_filed, key_shared): Everything goes through the Courthouse. Records are certified and public; the Old District's trust is spent.
- **Independent** (page_held, key_kept): Library and Old District keep custody. Records are private and the trail relies on witnesses and signed statements.
- **Mixed A** (page_filed, key_kept): A certified record in the Courthouse, a private cooper's table.
- **Mixed B** (page_held, key_shared): A Library custody record, a shared cipher table.

Ship order: Ship order for the engine: 1) the eight cases with a fixed default of page_filed and key_shared and no when filter; 2) the flag step, the filter and the endings lookup. Each case stays solvable at every step.

## Side mysteries
- **The Stag Paper Trail**: Stag paper turns up in cases 3, 7 and 8; the requisition lists twelve sheets and the pasted sheet, the Palace order and the pledge cover them. NEEDS: cross-case evidence memory for a payoff; readable as text today.
- **The Nicked Star**: All eight pricked stars share one blunt point. The punch in case 8 explains it. NEEDS: seal tracking for the full payoff.
- **The Third D.**: In case 4 the note says 'D.'. Dunn, Davin and the Gull and Lantern all fit; the key slate settles it. TODAY (inside case 4).
- **Orphan Barrels**: The eight unpaid barrels from case 5 hold forty sacks' worth of space, the same as the salt moved in case 2. Story link only; a text note in the case 8 intro would carry it (not implemented).

## Finale and endings
Finale mystery-s1-08. Debt note, private-purse payments and the requisition decide it; Marr refused in writing, Halloway ran the audit, Pryce only stamped.
See campaign/campaign.json endings E1 to E4: keyed by verdict thorne plus (page_filed|page_held) x (key_shared|key_kept).

## Open items
- Hoot twist held pending Ahmed. Hoot is honest by default in every delivered file.
- Harbor and Inn hotspot lists pending from Awn.
- Book pages for the earlier Arabic sets (11-20, 96-100) are not drafted; they need verified sources first.