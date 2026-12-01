# Content rules and pipeline

## Rules

1. **Never invent a proverb, translation, or origin.** Every option shown to the
   player is a real saying with a real source.
2. Scenarios and evidence cards are fictional vignettes written for the game.
   The proverbs, their origins, and their sources are not fiction.
3. Explanations always frame proverbs as traditional lore ("recorded by
   Inwards", "attested in the Egyptian press"), never as verified weather fact.
4. Conflicting real sayings are presented honestly: the case explains that the
   sources disagree and asks which saying the day's evidence matches.

## Sources

### A. Verified claim set (Egyptian Coptic-calendar + two British anchors)

Seven claims researched and press-verified for the Proverb Court project
(wording verified against the cited pages):

| Key | Claim | Sources |
|---|---|---|
| C1 | Touba makes the young woman hunch over (from cold) | Al-Masry Al-Youm 2024-01-12, Al-Tareeq 2023-01-12 |
| C2 | Amshir, father of many gales, picks up the old woman and flies away | Al-Tareeq, Dar Al-Hilal |
| C3 | In Babah, go inside and close up against the cold | Al-Tareeq, Youm7 |
| C6 | Baramhat: go to the field and bring it back | Al-Tareeq, Arabic Wikipedia (Coptic calendar) |
| G1 | St Swithin's Day, if it does rain, full forty days it will remain | BBC Newsround, Met Office |
| UK1 | When the wind's in the east on Candlemas Day, there it will stick till the second of May | Inwards (1898), via Project Gutenberg #46338 |
| UK2 | March comes in like a lion and goes out like a lamb | Wikipedia "Weather lore", Met Office |

Each case using one of these carries the claim's URLs in its `sources` array.

### B. Inwards, *Weather Lore*, 3rd ed. (Elliot Stock, London, 1898)

Public domain. All remaining proverbs (French, Spanish, Scottish, Cornish,
German, Italian, Chinese, Dutch, Swedish, Shetland, Somerset, Rutland, Norfolk,
Japanese, Norwegian, Yorkshire lines) come from this collection, with the
origin attribution Inwards printed.

Verification: two independent OCR scans of the 1898 third edition are kept
outside the repo (a local scan and the Internet Archive Cornell copy,
`cu31924011803958`). `tools/build_cases.py` normalizes whitespace and
punctuation and requires every quoted proverb to appear **verbatim in both
scans**, with its attribution on the same line, before it can enter
`src/shared/cases.json`. A proverb that fails either scan is dropped from the
pool (one candidate, "A windy May makes a fair year. - Portugal", failed the
second scan and was excluded this way).

## Pipeline

```
claims/*.json + two Inwards scans
        |
        v
tools/build_cases.py   (verify pool -> assemble 30 cases -> shuffle options,
        |               assign deterministic option ids, write cases.json)
        v
src/shared/cases.json  (committed; input to app + content integrity test)
```

Case design:

- 30 cases (a full monthly rotation), 12 regions.
- Difficulty: 15 x 1, 12 x 2, 3 x 3. Difficulty 3 cases are the "sources
  disagree" cases (France's two February-rain sayings; French vs Spanish cold
  April).
- Each case: title, region, fictional scenario, 2-3 evidence cards, 4 options
  (1 correct + 3 thematically-plausible distractors, all real), explanation
  naming the source, `sources` array.
- Option order is shuffled with a per-case deterministic seed, so the correct
  answer position varies but is stable for a given case id.

## Streak and voting

- Streak: consecutive UTC days answered; today counts once answered, otherwise
  the streak counts back from yesterday (`computeStreak`).
- Community distribution counts first answers only: a Redis lock
  (`lock:<caseId>:<user>`, SET NX) makes each user's first verdict the only one
  recorded. Re-opening the case shows your verdict and the results instead of a
  second ballot.
