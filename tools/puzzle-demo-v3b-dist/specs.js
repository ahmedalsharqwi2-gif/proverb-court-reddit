export const specs = { docs: {
  "key": "docs",
  "caseId": "mystery-s1-03",
  "title": "Rebuild the old sheet",
  "prompt": "Put the torn pieces in order so they read as one sentence. Then mark every part of the pasted sheet that the old words do not support.",
  "hints": [
    "Read the three pieces aloud. One starts the sentence, one ends it.",
    "Set the rebuilt sentence beside the pasted sheet, part by part.",
    "The paper itself is a part too: compare the watermarks."
  ],
  "fragments": [
    { "id": "f3", "text": "of the city, not of any single house" },
    { "id": "f1", "text": "the sluice and quay tolls" },
    { "id": "f2", "text": "remain the common charge" }
  ],
  "answerOrder": ["f1", "f2", "f3"],
  "pasted": [
    { "label": "Opening words", "text": "the sluice and quay tolls" },
    { "label": "What happens to the tolls", "text": "fall to" },
    { "label": "Who holds them", "text": "the keeper of the Palace stores" },
    { "label": "Watermark", "text": "A stag" }
  ],
  "altered": [1, 2, 3],
  "finding": {
    "title": "The old words, rebuilt",
    "glance": "The torn pieces read as one sentence.",
    "detail": "Put in order, the pieces read: the sluice and quay tolls remain the common charge of the city, not of any single house. The pasted sheet reads: the sluice and quay tolls fall to the keeper of the Palace stores. Its watermark is a stag, not a crescent."
  }
}
, marks: {
  "key": "marks",
  "caseId": "mystery-s1-05",
  "title": "Read the carved line",
  "prompt": "Decode the line carved on the cooper's door with his table of signs. Tap a sign, then tap its letter.",
  "hints": [
    "The line has three groups of signs. Each group is one word.",
    "The cooper says the line holds the count, the goods and the terms.",
    "Check your reading against the barrels taken and the money in the tin."
  ],
  "table": {
    "E": "▲", "I": "●", "G": "■", "H": "◆", "T": "◐", "B": "◑", "A": "◒",
    "R": "◓", "L": "▼", "S": "◀", "U": "▶", "N": "✚", "P": "✖", "D": "≈"
  },
  "groups": ["▲●■◆◐", "◑◒◓◓▲▼◀", "▶✚✖◒●≈"],
  "plaintext": "EIGHT BARRELS UNPAID",
  "records": [
    "Eight new barrels left the cooper's yard after dark.",
    "The cash tin shows nothing was paid in on the twelfth."
  ],
  "finding": {
    "title": "The carved line, decoded",
    "glance": "The line holds the count, the goods and the terms.",
    "detail": "Decoded with the cooper's table, the line reads EIGHT BARRELS UNPAID. It matches the eight barrels that left the yard, and the cash tin shows nothing paid in that day."
  }
}
, seals: {
  "key": "seals",
  "caseId": "mystery-117",
  "title": "Check the stones against the map",
  "prompt": "Compare the certified survey map with the photograph of the stones. Mark every line where the ground does not match the map, then say which one was disturbed.",
  "hints": [
    "A stone that stood for fifty years should look like it did.",
    "Compare the position, the age of the earth and which side faces up.",
    "The map is certified and matches the estate book."
  ],
  "rows": [
    { "label": "Position", "map": "On the old oak line, marked as crosses", "ground": "A stone's throw into the younger cousin's side" },
    { "label": "Age", "map": "Said to have stood for fifty years", "ground": "Fresh earth at the bases, with drag marks in the soil" },
    { "label": "Faces", "map": "Weathered tops", "ground": "Weathered tops face down, pale lichen side faces up" },
    { "label": "Number", "map": "Two stones", "ground": "Two shifted stones" }
  ],
  "differs": [0, 1, 2],
  "options": [
    { "id": "stones", "text": "The two stones" },
    { "id": "map", "text": "The survey map" },
    { "id": "book", "text": "The estate book" }
  ],
  "disturbed": "stones",
  "finding": {
    "title": "The stones do not match the map",
    "glance": "The ground disagrees with the certified map.",
    "detail": "The certified map puts the stones on the old oak line. The photograph shows them a stone's throw into the younger cousin's side, flipped lichen side up, with fresh earth and drag marks at their bases. The map and the estate book agree; the stones are what changed."
  }
}
 };
