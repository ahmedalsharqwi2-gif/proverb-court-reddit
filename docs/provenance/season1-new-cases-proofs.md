# Season One new cases: solvability proofs

Each proof is mechanical over the delivered case JSON and can be re-run at any time. Checks per case: every referenced question and evidence id exists among the active items; exactly four questioned characters with three questions each; the questions on the solve path fit the question budget; at least two genuine contradictions, each pairing one answer with one record; no optional card is decisive; no word of the proverb's wording appears in any pre-verdict text (setting, intro, characters, evidence, questions, verdicts, reasons, puzzle prompts); no emdash anywhere. Cases 7 and 8 are checked under all four flag combinations (page_filed|page_held x key_shared|key_kept); the decisive evidence and the solve-path questions are unconditional in every combination.

A wrong verdict is refuted by named evidence, quoted here from the case's own truth text. The optional Seal Mark card in each case never appears on any solve path.

## mystery-s1-02: The Order After the Tide

Question budget 6; max 3 supports, 2 contradictions. Correct verdict: pryce. Reason: r-backdate.

### Solve path (decisive)
- evidence gatelog (The gate log)
- evidence weighslip (The weigh-house slip)
- question pryce-order (When did you stamp the release order?)

### Contradictions
- **c-noon**: Pryce says he stamped the order at noon and the barge sailed on it, but the gate log has the Heron gone on the night tide, hours before noon. Pairs: question pryce-order (When did you stamp the release order?) + evidence gatelog (The gate log).
- **c-quay**: Pryce says he never left the copy office before the stamp was dry, but the weigh-house slip carries his signature as witness on the evening before the sailing. Pairs: question pryce-quay (Were you at the quay before the order was stamped?) + evidence weighslip (The weigh-house slip).

### Wrong verdicts refuted
- **Lena carried the salt away without leave**: refuted by pass (Lena's toll pass), weighslip (The weigh-house slip). Lena carried a weighed cargo on the quay's leave, with a stamped toll pass.
- **Brask was paid to let the barge go**: refuted by cashbook (The harbor cash book), gatelog (The gate log). Brask logged everything in plain ink and his cash book is clean.
- **Joss kept sacks back at the weigh-house**: refuted by weighslip (The weigh-house slip). Joss weighed forty and loaded forty.

### Checks
- single configuration: PASS (2 solve-path questions, budget 6)
- Optional Seal Mark card: seal2, sets flag seal_2, never on the solve path.
- Proverb leak words checked: time, gentleman, gentle.
- Proverb mechanic: wait-and-compare. TODAY (timeline on the deduction desk as pinned cards)

## mystery-s1-03: The Pasted Sheet

Question budget 6; max 3 supports, 2 contradictions. Correct verdict: fenn. Reason: r-copyist.

### Solve path (decisive)
- evidence slips (The reading slips)
- evidence issueslip (The Courthouse stores slip)
- question fenn-volume (Which scrolls did you read?)

### Contradictions
- **c-volume**: Fenn says he never read the Weights scroll, but the reading slips show his signed slips for it on the fifth and the sixth. Pairs: question fenn-volume (Which scrolls did you read?) + evidence slips (The reading slips).
- **c-paper**: Fenn says he carries no paper from his office, but the replacement sheet is stag paper, issued by the Courthouse stores to him on the third. Pairs: question fenn-paper (What do you write on?) + evidence issueslip (The Courthouse stores slip); question fenn-paper (What do you write on?) + evidence newsheet (The pasted sheet).

### Wrong verdicts refuted
- **Selene swapped the sheet herself**: refuted by stock (The library's paper stock). Selene's shelves hold no stag paper at all.
- **Ilsa swapped the sheet and then reported it**: refuted by slips (The reading slips), binderlog (The binder's tally card). Ilsa first asked for the scroll on the seventh, after the scraps were already in the ash.
- **Caleb pasted in a new sheet while rolling the scroll**: refuted by newsheet (The pasted sheet). Caleb pastes with hide glue, and the new sheet is flour paste.

### Checks
- single configuration: PASS (2 solve-path questions, budget 6)
- Optional Seal Mark card: seal3, sets flag seal_3, never on the solve path.
- Proverb leak words checked: fathom, fathoms, water, heart, person, deep, know, ten, length, lengths.
- Proverb mechanic: inner-vs-outer. TODAY

## mystery-s1-04: The Grey Case

Question budget 6; max 3 supports, 2 contradictions. Correct verdict: dunn. Reason: r-lodger.

### Solve path (decisive)
- evidence keyslate (Davin's key slate)
- evidence grate (The scrap from the Room 7 grate)
- question dunn-room (Where were you that evening?)

### Contradictions
- **c-room**: Dunn says he never left Room 7, but the key slate sends the Room 6 key to the Room 7 guest at the seventh bell. Pairs: question dunn-room (Where were you that evening?) + evidence keyslate (Davin's key slate).
- **c-note**: Dunn says he carries messages for no one, but a note found in his own grate orders 'D.' to fetch the grey case from Room 6. Pairs: question dunn-letter (Do you carry messages for anyone?) + evidence grate (The scrap from the Room 7 grate).

### Wrong verdicts refuted
- **Davin took the case after handing out the key**: refuted by keyslate (Davin's key slate). Davin's slate shows the key went to Room 7, and Davin never entered a guest room.
- **Mara took the case with her own spare key**: refuted by keyslate (Davin's key slate), lock (The Room 6 lock). Mara's spare keys are accounted for by that slate.
- **Wren hid his own case and called it stolen**: refuted by register (The inn register). Wren was at the common table with ten diners and lost the letter.

### Checks
- single configuration: PASS (2 solve-path questions, budget 6)
- Optional Seal Mark card: seal4, sets flag seal_4, never on the solve path.
- Proverb leak words checked: wall, walls, ear, ears, eye, eyes, screen, screens, shoji.
- Proverb mechanic: overheard. TODAY (a conceptual unlock, no gating): the question mara-boards is the natural first question, and the boards card is optional supporting evidence
- Wisdom note present (conceptual, not evidence, never referenced by the solution).

## mystery-s1-05: The Cooper's Carved Line

Question budget 6; max 3 supports, 2 contradictions. Correct verdict: dunn. Reason: r-courier.

### Solve path (decisive)
- evidence gateslate (The watch slate)
- evidence tally (The carved line on the door)
- question dunn-paid (Have you ever taken goods on credit here?)

### Contradictions
- **c-night**: Dunn says he never came to the Old District after dark, but the watch slate has a cart with a Courthouse lantern signed G. Dunn at the second bell on the twelfth. Pairs: question dunn-night (Were you in the Old District on the twelfth?) + evidence gateslate (The watch slate).
- **c-paid**: Dunn says he always pays in coin at once, but the carved line reads eight barrels unpaid, and the cash tin shows nothing paid in that day. Pairs: question dunn-paid (Have you ever taken goods on credit here?) + evidence tally (The carved line on the door); question dunn-paid (Have you ever taken goods on credit here?) + evidence cashtin (The cooper's cash tin).

### Wrong verdicts refuted
- **Stave sold the barrels and hid the sale in his code**: refuted by cashtin (The cooper's cash tin). The cooper's cash tin is empty for that day, so he lost the barrels and was not paid.
- **Hale took the barrels to cover unpaid staves**: refuted by yardbook (Widow Hale's tally cloth). Hale's tally cloth balances to the bundle and she sells staves, not barrels.
- **Mira let the cart through and kept the barrels**: refuted by gateslate (The watch slate). Mira wrote down Dunn's own signature and the cooper never passed her archway.

### Checks
- single configuration: PASS (2 solve-path questions, budget 6)
- Optional Seal Mark card: seal5, sets flag seal_5, never on the solve path.
- Proverb leak words checked: secret, secrets, jar, ladle, dipper, knows.
- Proverb mechanic: closest-hand. NEEDS: cipher block and server check. Optional cipher.requiresEvidence = key (table shown after the pots hotspot is inspected; if the integrator prefers, show it always)
- Wisdom note present (conceptual, not evidence, never referenced by the solution).

## mystery-s1-07: Two Hands, One Name

Question budget 6; max 3 supports, 2 contradictions. Correct verdict: pryce. Reason: r-hand.

### Solve path (decisive)
- evidence orderB (The Palace order)
- evidence clerkbook (The clerks' copy book)
- question pryce-copy (Did you stamp the Palace order?)

### Contradictions
- **c-chamber**: Pryce says the Registrar signed the order in his chamber at the fourth bell, but the roster has the Registrar in the Great Hall from the third bell to the fifth. Pairs: question pryce-copy (Did you stamp the Palace order?) + evidence roster (The Great Hall roster).
- **c-ink**: Pryce says he uses the Registrar's black ink, but the ink issue book gives Pryce's desk only brown, and the Palace order is in brown. Pairs: question pryce-ink (Which ink do you use at your desk?) + evidence inkbook (The ink issue book).

### Wrong verdicts refuted
- **Halloway signed the Palace order and now denies it**: refuted by roster (The Great Hall roster), oathbook (The oath book), inkbook (The ink issue book). The Registrar was in the Great Hall at the dated hour, so he could not have signed in his chamber.
- **Fenn signed the Palace order**: refuted by clerkbook (The clerks' copy book). Fenn's copies have an open H, even l letters and a backward slant.
- **Tarn copied the Registrar's signature from the oath book**: refuted by oathbook (The oath book). Tarn's oath book was not lent, and the order copies no genuine signature.

### Checks
- flags key_shared, page_filed: PASS (2 solve-path questions, budget 6)
- flags key_kept, page_filed: PASS (2 solve-path questions, budget 6)
- flags key_shared, page_held: PASS (2 solve-path questions, budget 6)
- flags key_kept, page_held: PASS (2 solve-path questions, budget 6)
- Optional Seal Mark card: seal7, sets flag seal_7, never on the solve path.
- Proverb leak words checked: written, pen, axe, cut, hewn.
- Proverb mechanic: record-outlasts-denial. TODAY as cards. NEEDS (optional): reason weighting so written records outrank spoken answers
- Wisdom note present (conceptual, not evidence, never referenced by the solution).

## mystery-s1-08: The Founding Ledger

Question budget 6; max 3 supports, 2 contradictions. Correct verdict: thorne. Reason: r-wright.

### Solve path (decisive)
- evidence debtnote (The steward house's debt note)
- evidence wages (The audit of payments)
- question thorne-agents (Did you give orders to clerks of the copy office?)

### Contradictions
- **c-debt**: Thorne says he owes the Palace nothing, but the debt note records that he owes the steward's house, to be cleared on the transfer of the tolls and stores. Pairs: question thorne-debt (Do you owe the steward's house anything?) + evidence debtnote (The steward house's debt note).
- **c-agents**: Thorne says he never gave orders to the copy office, but the audit shows his private purse paid Pryce and Fenn each quarter. Pairs: question thorne-agents (Did you give orders to clerks of the copy office?) + evidence wages (The audit of payments).

### Wrong verdicts refuted
- **Marr changed the entry to take the stores**: refuted by marrbook (The steward's letter book). Marr refused his offer in writing and reported the change.
- **Halloway changed the entry to hide his own audit**: refuted by wages (The audit of payments). Halloway led the audit that found the pattern.
- **Pryce planned the whole change on his own**: refuted by wages (The audit of payments), requisition (The stag paper requisition). Pryce stamped what he was handed.

### Checks
- flags key_shared, page_filed: PASS (2 solve-path questions, budget 6)
- flags key_kept, page_filed: PASS (2 solve-path questions, budget 6)
- flags key_shared, page_held: PASS (2 solve-path questions, budget 6)
- flags key_kept, page_held: PASS (2 solve-path questions, budget 6)
- Optional Seal Mark card: seal8, sets flag seal_8, never on the solve path.
- Proverb leak words checked: truth, oil, top, float, above.
- Proverb mechanic: surfacing. TODAY as a standalone case. NEEDS: seal tracking for the full payoff
- Wisdom note present (conceptual, not evidence, never referenced by the solution).