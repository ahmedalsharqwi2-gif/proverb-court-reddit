export const specs = { board: {
  "key": "board",
  "caseId": "mystery-s1-08",
  "title": "The reconstruction board",
  "prompt": "Eight cases, one plan. Pin every record that served the plan to the question it answers: why it was done, who took part, how it was done, and what was planned. Honest records stay on the table.",
  "hints": [
    "Read each record and ask which of the four questions it answers. A record answers exactly one, or none.",
    "The why is written in the Palace district: look for what was owed and what was offered.",
    "A record that clears someone is honest. It stays on the table, not on the board."
  ],
  "strands": [
    { "id": "why", "label": "Why it was done", "prompt": "What the Wright stood to gain." },
    { "id": "who", "label": "Who took part", "prompt": "Records that put a hand to the work." },
    { "id": "how", "label": "How it was done", "prompt": "Records that were changed, faked or taken." },
    { "id": "planned", "label": "What was planned", "prompt": "The end the changes were meant to serve." }
  ],
  "cards": [
    { "id": "weights", "caseId": "mystery-122", "caseTitle": "The Heavy Bales", "title": "The stall weights", "glance": "Ahti's set of stamped stall weights.", "text": "One stamped weight has been drilled and filled with lead, the plug polished to match.", "strand": "how" },
    { "id": "scaleregister", "caseId": "mystery-122", "caseTitle": "The Heavy Bales", "title": "The public scale book", "glance": "The scale mistress's book for the fair days.", "text": "Each of Ahti's bales re-weighed at the public scale comes out lighter, by the same margin, every time.", "strand": "how" },
    { "id": "inspection", "caseId": "mystery-122", "caseTitle": "The Heavy Bales", "title": "The inspection letter", "glance": "The fair board's inspection letter.", "text": "A surprise check of the public scale, ordered after the complaint, found it true to the grain.", "strand": "none" },
    { "id": "order", "caseId": "mystery-s1-02", "caseTitle": "The Order After the Tide", "title": "The release order", "glance": "The order releasing forty sacks to the Heron.", "text": "Forty sacks from the city salt store to the barge Heron, dated the twelfth, 'at noon', stamped with the Courthouse seal and signed by E. Pryce, clerk.", "strand": "how" },
    { "id": "weighslip", "caseId": "mystery-s1-02", "caseTitle": "The Order After the Tide", "title": "The weigh-house slip", "glance": "The slip for the sacks weighed out.", "text": "Forty sacks weighed out on the evening of the eleventh for a city store transfer. The weigher's line is signed by Joss. The witness line is signed 'E. Pryce, clerk'.", "strand": "who" },
    { "id": "cashbook", "caseId": "mystery-s1-02", "caseTitle": "The Order After the Tide", "title": "The harbor cash book", "glance": "The quay's takings for two days.", "text": "The takings for the eleventh and twelfth match the dockets. No stray deposit and no sum unaccounted for.", "strand": "none" },
    { "id": "newsheet", "caseId": "mystery-s1-03", "caseTitle": "The Pasted Sheet", "title": "The pasted sheet", "glance": "The thick sheet in the Weights scroll.", "text": "A cream sheet pasted into the scroll with flour paste. Its watermark is a stag, not a crescent. It reads: 'the sluice and quay tolls fall to the keeper of the Palace stores.'", "strand": "planned" },
    { "id": "slips", "caseId": "mystery-s1-03", "caseTitle": "The Pasted Sheet", "title": "The reading slips", "glance": "Slips signed at the keeper's desk.", "text": "Weights scroll: a slip for 'A. Fenn' on the fifth and another on the sixth, each signed at the desk. The next slip for it is Ilsa Moren's, on the seventh.", "strand": "who" },
    { "id": "grate", "caseId": "mystery-s1-04", "caseTitle": "The Grey Case", "title": "The scrap from the Room 7 grate", "glance": "Half a note, scorched at the edge.", "text": "Written on one scrap: 'D., the grey case in room six, before the ninth bell. Bring it to the usual door. E.P.' It was found in the grate of Room 7.", "strand": "who" },
    { "id": "case", "caseId": "mystery-s1-04", "caseTitle": "The Grey Case", "title": "The recovered grey case", "glance": "Found empty behind the stable.", "text": "The letter is gone. A drip of blue-dyed tallow is on the lid, and Mara says only Room 7's candles are dyed blue.", "strand": "how" },
    { "id": "tally", "caseId": "mystery-s1-05", "caseTitle": "The Cooper's Carved Line", "title": "The carved line on the door", "glance": "A line of small signs carved in the cooper's door.", "text": "The last line carved for the twelfth is a row of signs in three groups, then a pricked-star buyer sign. The cooper says the line holds the count, the goods and the terms. Use the decoding puzzle.", "strand": "how" },
    { "id": "stones", "caseId": "mystery-117", "caseTitle": "The Flipped Stones", "title": "The photograph of the stones", "glance": "A photograph of the two shifted stones.", "text": "The weathered tops face down and the pale lichen side faces up. Fresh earth lies at their bases, with drag marks in the soil.", "strand": "how" },
    { "id": "orderB", "caseId": "mystery-s1-07", "caseTitle": "Two Hands, One Name", "title": "The Palace order", "glance": "The order moving the Palace ledger.", "text": "The order moves the keeping of the Palace stores' ledger to the Palace steward's house. It is dated the ninth, fourth bell, 'signed in my chamber', in brown ink, with the Courthouse seal. The signature: the H is made in one loop, the two l letters are unequal, and the line ends in a level tail.", "strand": "planned" },
    { "id": "roster", "caseId": "mystery-s1-07", "caseTitle": "Two Hands, One Name", "title": "The Great Hall roster", "glance": "The posted roster of the oath-taking.", "text": "On the ninth the Registrar sat at the oath-taking in the Great Hall before the whole bench from the third bell to the fifth.", "strand": "none" },
    { "id": "pledge", "caseId": "mystery-s1-08", "caseTitle": "The Founding Ledger", "title": "The Palace pledge entry", "glance": "The Palace copy of the pledge entry.", "text": "The pledge entry now reads that the tolls and the stores belong to the Palace stores alone. It is written on stag paper pasted over the original sheet.", "strand": "planned" },
    { "id": "debtnote", "caseId": "mystery-s1-08", "caseTitle": "The Founding Ledger", "title": "The steward house's debt note", "glance": "A note found tucked under the lantern bench.", "text": "A note records that Magistrate Thorne owes the Palace steward's house a large sum due at midsummer, with the line: 'to be cleared on the transfer of the tolls and stores'.", "strand": "why" },
    { "id": "marrbook", "caseId": "mystery-s1-08", "caseTitle": "The Founding Ledger", "title": "The steward's letter book", "glance": "The steward's copied letters.", "text": "A letter from Thorne offers the steward's house the tolls and stores 'when the Ledger is brought into order'. Marr's reply refuses until it is shown to be lawful. She reported the changed entry to the Registrar the day she found it.", "strand": "why" },
    { "id": "wages", "caseId": "mystery-s1-08", "caseTitle": "The Founding Ledger", "title": "The audit of payments", "glance": "The audit's list of private payments.", "text": "Each quarter, payments to Pryce and to Fenn were made from the Magistrate's private purse, not from the Courthouse accounts.", "strand": "who" },
    { "id": "punch", "caseId": "mystery-s1-08", "caseTitle": "The Founding Ledger", "title": "The star punch", "glance": "A small punch drawn from the lily pool.", "text": "A fine steel punch with a nicked tip, found in the lily pool. Its mark is a star with one blunt point, the same as the pricked stars found across the city. It carries the engraved initials 'A.T.'.", "strand": "who" }
  ],
  "finding": {
    "title": "The Founding Ledger, reconstructed",
    "glance": "One purse, one punch, one plan.",
    "detail": "Thorne owed the steward's house a large sum, to be cleared if the tolls and stores passed to the Palace. The Ledger said they belonged to the city's common charge, so he paid Pryce and Fenn from his private purse to change the records around it: the order, the sheet, the tally and the stones, each marked with a star from a nicked punch engraved A.T. The stag paper came by a requisition under his sponsor stamp. Marr refused his offer in writing and reported the change. Halloway led the audit that found the pattern. Pryce stamped what he was handed."
  }
}
 };
