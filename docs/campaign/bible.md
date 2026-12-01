# Daily Verdict Season One: The Secrets of the Old City

Marking: **TODAY** = works on the engine as built. **NEEDS** = needs an engine feature that is not built, so it is design only until built.

## Engine rules
- Every case is a standalone MysteryCase and is fully playable on today's engine.
- District names are story labels today. Only the shop scene exists, so every case plays in the shop-style scene. District scenes are NEEDS: district scenes.
- Campaign flags (campaign.requires and campaign.sets) are stored data. Reading and writing them across cases is NEEDS: saved flags between cases.
- Anything that changes a later case based on an earlier choice is NEEDS: narrative branching. The Linear Cut below is the version that ships on today's engine.

## Premise
You are a trainee judge in the Old City. Hoot, an owl who has perched in the Courthouse rafters for decades, is your guide. Eight cases look unrelated: a bazaar scale, a harbor order, a library page. Each one is a small fraud, and each one changes a record. Together they are one plan to rewrite the Founding Ledger, the city's record of who holds the weights, the sluice and quay tolls, the boundary stones and the Palace grain reserve.

## Hidden truth (for the team, not the player)
The Ledger Wright is Magistrate Aurelian Thorne, the trainee's own sponsor and the judge who appointed them. Years ago the Ledger placed the Palace grain reserve and the harbor tolls in the city's common trust. Thorne is in debt to the Palace steward's house and plans to make the records say the Palace holds them outright, then sell. He cannot change the Ledger openly, so he changes the small records around it first: weights, orders, pages, ledgers, boundary marks. Each fraud was run by a deniable agent from the Courthouse copy office (Pryce, Fenn) or by a person in debt to him (Orrin). Every agent leaves a Seal Mark, a tiny pricked star, because Thorne uses it to count which records are done. A trainee who spots the star learns the plan; a trainee who does not still solves each case.

Hoot's secret: Hoot guided Thorne when Thorne was a trainee. Hoot has suspected him for a year and could not prove it. He chose a new trainee because a fresh pair of eyes owes Thorne nothing. He keeps this from the player until the Courthouse case because he is afraid he made Thorne. His hints are fair clues, never answers.

## Eight cases
| # | ID | Source | Location | Title | Requires | Sets |
|---|---|---|---|---|---|---|
| 1 | mystery-122 | REUSED, delivered case 122 (Finnish scale weights) | Bazaar | Scale weights | - | s1_bazaar_done |
| 2 | mystery-s1-02 | NEW, delivered | Harbor | The Order After the Tide | s1_bazaar_done | s1_harbor_done |
| 3 | mystery-s1-03 | NEW, delivered | Library | The Pasted Page | s1_bazaar_done | s1_library_done |
| 4 | mystery-s1-04 | NEW, to write next | Inn | The Whispering Walls | s1_harbor_done, s1_library_done | s1_inn_done |
| 5 | mystery-s1-05 | NEW | Old District | The Cooper's Tally | s1_inn_done | s1_oldtown_done |
| 6 | mystery-117 | REUSED, delivered case 117 (Portuguese boundary stones) | Old District to Palace gate | Boundary stones | s1_oldtown_done | s1_stones_done |
| 7 | mystery-s1-07 | NEW | Courthouse | Two Hands, One Name | s1_stones_done | s1_courthouse_done |
| 8 | mystery-s1-08 | NEW | Palace district | The Founding Ledger | s1_courthouse_done | s1_palace_done |

Reused existing cases: 122 (case 1) and 117 (case 6). New cases: 2, 3, 4, 5, 7, 8.

### Case 1: Scale weights (Bazaar)
- ID: mystery-122 (REUSED, delivered case 122 (Finnish scale weights))
- Proverb: Finnish (as delivered)
- Role in the arc: Tutorial and hook. Orrin's weights are heavy-underweight; one weight carries a pricked star.
- Engine: TODAY
- Puzzle types and purpose:
  - hidden objects: touch the shop's objects to find the altered weights, because the proof is physical
  - contradictions: a trader's claim against the weights, to teach supports and clashes
  - presenting evidence to witnesses: show Orrin the weight and star
  - final verdict: 3-step verdict
- Campaign changes: Add campaign field, one optional evidence card (the starred weight) and a Hoot line. The card and the line need a re-run through the checker. NEEDS (for the new card only if hidden-object scenes expect a new object).

### Case 2: The Order After the Tide (Harbor)
- ID: mystery-s1-02 (NEW, delivered)
- Proverb: Italian: Il tempo è galantuomo
- Role in the arc: A salt shipment is papered after it leaves. Pryce is the culprit. Shows the Courthouse is involved and the Wright's agents move city stores.
- Engine: TODAY (timeline as pinned cards and strings on the deduction desk). NEEDS: a real timeline tool for a stronger version.
- Puzzle types and purpose:
  - timeline: tide, gate log, order and weigh slip must be put in order; the order's date is impossible against the tide
  - contradictions: two genuine clashes with Pryce
  - presenting evidence to witnesses: gate log and slip shown to Pryce
  - final verdict: 3-step verdict
- Campaign changes: Seal Mark on the order. Introduces Pryce, Brask.

### Case 3: The Pasted Page (Library)
- ID: mystery-s1-03 (NEW, delivered)
- Proverb: Korean: 열 길 물속은 알아도 한 길 사람 속은 모른다
- Role in the arc: A page of the Weights volume was replaced; the old words say the tolls are the city's common charge. Fenn is the culprit. Names the plan's goal.
- Engine: TODAY (fragments as a text card). NEEDS: torn-document drag-and-join interaction; NEEDS: the disposition choice (branching).
- Puzzle types and purpose:
  - torn-document reconstruction: three fragments rebuild the original sentence, which proves what was removed
  - signature comparison: paper watermark match between the new page and the issue book (a mark comparison, the same skill as a signature)
  - contradictions: two genuine clashes with Fenn
  - evidence board: slips, issue book and stock together
  - final verdict: 3-step verdict
- Campaign changes: Seal Mark on the pasted page. End-of-case disposition CHOICE (see Choices): file the page with the Courthouse, or keep it in Library custody.

### Case 4: The Whispering Walls (Inn)
- ID: mystery-s1-04 (NEW, to write next)
- Proverb: Japanese: 壁に耳あり障子に目あり (walls have ears, screens have eyes). Sources checked: nacos.org, ja.wiktionary.
- Role in the arc: A guest's letter case vanishes from a locked room. Mara overheard a meeting through the wall. The thief is a courier of Pryce's. Connects Pryce, Davin and the salt.
- Engine: TODAY (lock as an evidence card with a code reasoned out; NEEDS: a real combination-lock interaction).
- Puzzle types and purpose:
  - combination lock: the room's strongbox opens by a code found in the inn register's room numbers, so the lock is earned from evidence
  - timeline: who was in which room when
  - presenting evidence to witnesses: Mara's overheard words against the register
  - contradictions: courier's alibi against the wall evidence
  - final verdict: 3-step verdict
- Campaign changes: CHOICE: expose Davin's small side deal or let it rest. Affects Mara's cooperation in case 5.

### Case 5: The Cooper's Tally (Old District)
- ID: mystery-s1-05 (NEW)
- Proverb: Swahili: Siri ya mtungi aijuaye kata (the secret of the jar is known by the ladle). Source seen: swahili.live; a second source is still to be confirmed.
- Role in the arc: A cooper's tally book is a coded record of barrels, but the code lists the salt shipment's route. Orrin supplies the key if the player was fair to him.
- Engine: TODAY (decoding as a card with a key card). NEEDS: a decoding interaction; NEEDS: variant budgets by earlier choice (branching).
- Puzzle types and purpose:
  - decoding: a symbol-for-quantity cipher with its key hidden in a dye pot, so the key is a found object and not a guess
  - hidden objects: the key is a touchable object
  - contradictions: cooper's claim against the decoded totals
  - final verdict: 3-step verdict
- Campaign changes: If Mara cooperated (case 4) the key is found sooner; if not, one witness question is spent finding it. Observable: question budget +1 or -1.

### Case 6: Boundary stones (Old District to Palace gate)
- ID: mystery-117 (REUSED, delivered case 117 (Portuguese boundary stones))
- Proverb: Portuguese (as delivered)
- Role in the arc: Someone moved the boundary stones between the common ground and the Palace ground. Reading them correctly opens the Palace district.
- Engine: TODAY. Unlocking the Palace is NEEDS: an unlock gate.
- Puzzle types and purpose:
  - hidden objects: find the stones' marks
  - contradictions: a surveyor's claim against the stones
  - evidence board: the stones' positions against the Library's old page
  - final verdict: 3-step verdict
- Campaign changes: Add campaign field, one optional card tying the stones to the old page's words, and a Hoot line. Needs a re-run through the checker.

### Case 7: Two Hands, One Name (Courthouse)
- ID: mystery-s1-07 (NEW)
- Proverb: Russian: Что написано пером, того не вырубишь топором (what is written with a pen cannot be cut out with an axe). Sources seen: ru.wiktionary.org, aif.ru, archive.grunwald.ca.
- Role in the arc: Two orders carry Halloway's signature; one is forged. Proves Pryce signed for the Registrar, clears Halloway, and exposes who gave the order. Hoot reveals his secret.
- Engine: TODAY (signature as detail text). NEEDS: a signature overlay interaction; NEEDS: the branching variants.
- Puzzle types and purpose:
  - signature comparison: three genuine Halloway signatures against two orders, because only handwriting detail separates them
  - evidence board: connect the whole season's records
  - presenting evidence to witnesses: show Halloway the forged order
  - contradictions: Pryce's account against the stationery issue book
  - final verdict: 3-step verdict
- Campaign changes: The pasted page appears here either as a Courthouse copy (if filed) or as the Library original (if held). See Choices.

### Case 8: The Founding Ledger (Palace district)
- ID: mystery-s1-08 (NEW)
- Proverb: Spanish: La verdad, como el aceite, quedan encima siempre (Cervantes Virtual Refranero entry seen: cvc.cervantes.es).
- Role in the arc: Finale. The audit of the Palace stores shows the pledge was changed. Thorne is the Wright.
- Engine: TODAY as a standalone case. NEEDS: Palace district scene; NEEDS: endings branching; NEEDS: saved flags.
- Puzzle types and purpose:
  - evidence board: every earlier record pinned, one string per case
  - combination lock: the ledger chest opens with a code taken from the six Seal Marks counted in order
  - timeline: the season's record changes in order
  - presenting evidence to witnesses: show Thorne the season's records
  - final verdict: 3-step verdict
- Campaign changes: Four endings, chosen by route, mark count and one disposition choice. See Endings.

## Cast
- **Hoot** (Owl guide). Mentor to the player; former guide to Thorne. Hidden motive: Wants Thorne stopped but fears the truth will show he failed him. Withholds his suspicion until case 7. Cases: [1, 2, 3, 4, 5, 6, 7, 8]. TODAY (as intro and outro text and hint lines; no new engine)
- **Magistrate Aurelian Thorne** (Sponsor judge; the Ledger Wright). Appointed the player. Employs Pryce and Fenn. Owes the Palace steward's house. Hidden motive: Rewrite the Ledger so the Palace holds the stores and tolls, then sell them to clear his debt. Cases: [1, 7, 8]. TODAY (named in intros; becomes a witness in case 8)
- **Registrar Corin Halloway** (Head of the Courthouse records office). Thorne's rival; Pryce and Fenn's nominal superior. Hidden motive: Looks like the villain because everything is stamped by his office. In truth he is trying to catch the forger and does not trust the player until the player brings him evidence. Cases: [3, 7, 8]. TODAY
- **Edmund Pryce** (Courthouse clerk). Thorne's agent; case 2 culprit. Hidden motive: Owes Thorne for a pardoned debt. Cases: [2, 7]. TODAY
- **Ambrose Fenn** (Courthouse copyist). Thorne's agent; case 3 culprit; shares a stationery stock with Pryce. Hidden motive: Believes the swap is a harmless tidy-up and that the Palace really owns the tolls. Cases: [3, 7]. TODAY
- **Mara Quill** (Innkeeper of the Gull and Lantern). Hears everything through her walls. Her brother Davin is a harbor hand who ran a small side deal for Pryce. Hidden motive: Protects Davin first, the truth second. Her silence is a choice the player can influence. Cases: [4, 5, 8]. TODAY
- **Teodor Brask** (Harbor master). Honest, but pressured to take 'a clerk's word'. Hidden motive: Fears losing his post, so he logs everything in plain ink as armor. Cases: [2, 6, 8]. TODAY
- **Selene Arkwright** (Head librarian). Keeps copies of old Ledger pages in a locked cabinet; suspects Fenn. Hidden motive: Has hidden the true page copies because she does not trust the Courthouse to keep them. Cases: [3, 5, 8]. TODAY
- **Basil Orrin** (Scale-maker in the Bazaar). Made the false weights in case 1 under debt to Thorne's agents. Hidden motive: Wants out; will give the player the coded tally key in case 5 if treated fairly. Cases: [1, 5]. TODAY (case 1 text needs the connective additions listed below)

## Locations (each has a function)
- **Bazaar**: Where weights and prices are tested. Teaches touchable evidence and shows how small frauds hide in daily trade. Case 1. NEEDS: district scene. Today: shop scene as the Bazaar.
- **Harbor**: Holds the movement records (tide, gate log, toll pass). Teaches timelines. Case 2. Brask is the anchor witness. NEEDS: district scene.
- **Inn**: The gossip exchange. A place where witnesses talk and overhear; teaches contradictions between what people say they heard. Case 4. Mara is the anchor witness. NEEDS: district scene.
- **Library**: Holds the record copies and the means to rebuild damaged documents. Case 3. Selene is the anchor witness. NEEDS: district scene and torn-document interaction.
- **Old District**: Where private trade and coded tallies live. Teaches decoding. Cases 5 and 6. Orrin is the anchor witness. NEEDS: district scene.
- **Courthouse**: Where the player's authority comes from and where records are stamped. Teaches signature comparison and the chain of custody for evidence. Case 7. NEEDS: district scene.
- **Palace district**: Unlockable after case 6 is solved. Holds the grain reserve and the Founding Ledger. It is where the finale takes place. Closed until the boundary stones are read correctly, which is why case 6 comes first. NEEDS: district scene and an unlock gate (saved flags between cases).

## Interconnected evidence and optional discoveries
A pricked star appears on six records, one per case 1 to 6. Each is an optional discovery inside an evidence card's detail text, so it is fair and already part of the card. Four of six is enough to unlock the Palace deduction in the finale. Tracking which marks the player noticed is NEEDS: inspect tracking. Today the Seal Mark text is simply readable.

## Decisions and their consequences
- **choice_page** after case 3: File the page with the Courthouse (route_book) / Keep the page in Library custody (route_ink)
  - If filed: in case 7 the Courthouse copy is a tampered duplicate and Halloway cites it; the player has one fewer clean card but Halloway starts cooperative. If held: in case 7 the original page is a clean evidence card, Selene appears as a witness, and Halloway starts hostile (one fewer witness question).
  - Both options are fair: the verdict stays the same, but the cards and witness lines differ.
  - NEEDS: narrative branching and saved flags.
- **choice_davin** after case 4: Let Davin's small side deal rest / Expose Davin to the harbor
  - Rest: Mara keeps cooperating, case 5 key found at once (budget +1).
  - Expose: Mara refuses to talk in case 5 and again in case 8; the key costs one question (budget -1), and one finale witness is missing.
  - NEEDS: narrative branching.
- **choice_stones** after case 6: Show Hoot the whole file / Keep your suspicion from Hoot
  - Show: hoot_trust; Hoot reveals his past in case 7 and adds the one hint about Thorne.
  - Keep: Hoot withholds his secret until the finale; case 7 has no extra hint.
  - NEEDS: narrative branching.

## Routes
- **By the Book**: You file evidence with the Courthouse. Halloway is an ally; the evidence trail is official but a copy can be tampered with.
  - Case 7: Halloway cooperative; filed page is a tampered copy to be caught.
  - Case 8: an official trial setting; Halloway presents the record.
  - Ending lean: The Open Ledger, or The Half-Told Truth.
- **Follow the Ink**: You keep evidence in Library custody and trace the paper and ink yourself. Selene is the ally; Halloway is hostile until shown proof.
  - Case 7: clean original evidence and Selene as witness; Halloway starts hostile.
  - Case 8: a private reckoning in the Palace stores; Selene presents the true page copies.
  - Ending lean: The Quiet Correction, or The Wright's Bargain.

Linear Cut (today's engine): Today's engine: the eight cases play in order as standalone cases. The default route is By the Book. Case 3's disposition, case 4's choice and case 6's choice are fixed as: file the page, let Davin rest, show Hoot. Everything else works. The season still reads as one story because evidence, characters and intros connect.

## Side mysteries (optional)
- **The Owl's First Perch**: Who did Hoot guide before? Three hints: Hoot's reluctance in case 2, a tarnished judge's ring in case 4, and a perch scratched with an A in case 7. Solution: Aurelian Thorne. NEEDS: cross-case evidence memory.
- **The Missing Weight**: One standard weight from the Bazaar set (case 1) turns up as a doorstop in the Harbor weigh-house (case 2). Solution: Orrin's weights were exchanged at the weigh-house; it ties the Bazaar to the salt. NEEDS: cross-case evidence memory.
- **The Stag Paper Trail**: Stag paper appears in cases 2, 3 and 7; counting issues from the Courthouse stores shows twelve sheets issued and only eleven used. Solution: The twelfth sheet is the forged order in case 7. NEEDS: cross-case evidence memory.
- **Davin's Debt**: Davin's side deal with Pryce is small and has a sympathetic reason: he was repaying Mara's inn loan. Solution: He was told it was a legal courier job. NEEDS: cross-case evidence memory; the story is readable as text today.

## Finale: mystery-s1-08
In the Palace stores the audit of the Founding Ledger shows the pledge page was replaced, the boundary stones moved, the tolls changed and the salt moved. Every change is dated and every change ends in the same pricked star.
Verdict options: Thorne (correct), Halloway, Pryce, Palace steward
Thorne's sponsorship stamp on the stationery requisitions, the debt note from the steward's house, the star counts, and Hoot's account. Halloway is cleared by the two-hands case. Pryce only carried out orders. The steward is a creditor, not the author.
Every wrong verdict is refuted by a specific evidence card, as in the delivered cases.

## Endings
The verdict on guilt never branches. Endings differ only in what the player does with the proof, so all endings are consistent with the same truth. Endings are NEEDS: narrative branching and saved flags. Linear Cut ending: E1.
- **E1 The Open Ledger** (needs route_book and seal_count_ge4 and hoot_trust): Thorne is tried in the open. The Ledger is restored from the Library's copies and the Courthouse record. Halloway reforms the copy office. Consistent because: The filed page was caught as a copy, and the true copies came from Selene's cabinet.
- **E2 The Quiet Correction** (needs route_ink and seal_count_ge4): Selene restores the Ledger from her private copies. Thorne leaves the city without a trial. The Courthouse never learns the whole story and Halloway stays wary of the player. Consistent because: The original page stayed in Library custody, so there was no public record of the crime.
- **E3 The Half-Told Truth** (needs seal_count below 4 (either route)): Thorne is convicted only for forging the harbor order. The pledge changes remain in the Ledger and the Palace keeps the stores. The mystery stays open for a second season. Consistent because: Without four marks the player lacks the proof that links the cases, so only the single case can be tried.
- **E4 The Wright's Bargain** (needs route_ink and seal_count_ge4 and not hoot_trust): Thorne offers the true pages back in exchange for exile. The player accepts. The Ledger is restored, but Hoot leaves the rafters, having wanted a public trial. Consistent because: Without Hoot's trust the player has no corroborating witness, so a private trade is the only enforceable outcome.

## Flags
s1_bazaar_done, s1_harbor_done, s1_library_done, s1_inn_done, s1_oldtown_done, s1_stones_done, s1_courthouse_done, s1_palace_done, route_book, route_ink, hoot_trust, seal_count_ge4, page_filed, page_held

## Delivery schedule
Now: this bible (JSON and markdown); case mystery-s1-02 (Harbor); case mystery-s1-03 (Library)
Next: mystery-s1-04; mystery-s1-05; mystery-s1-07; mystery-s1-08; campaign additions for mystery-122 and mystery-117 (with the existing cases re-checked)

## Open items
- Swahili proverb for case 5 needs a second source before the case is written.
- Awn must confirm the campaign field shape accepts flag names as plain strings.
- Cases 122 and 117 would get only an optional campaign field and one optional card each; Awn to confirm that touching delivered cases is acceptable.