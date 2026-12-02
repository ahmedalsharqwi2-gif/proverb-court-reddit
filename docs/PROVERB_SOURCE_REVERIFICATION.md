# Proverb source re-verification (2026-12-02)

Re-verification of every Book of Wisdom source URL that failed the automated
checker, per the release brief. Method: the node checker (`tools/verify/book-check.mjs`,
plain GET, bot-friendly UA) was re-run, then every non-2xx URL was fetched through an
independent fetcher, and ambiguous cases were cross-checked with web search.

## Result

**0 dead links. 0 replacements needed. All 18 failures were crawler-blocking,
not missing pages.**

The node checker: 113 unique URLs, 95 returned 2xx, 18 did not
(403 ×11, 404 ×2, 525 ×1, 429 ×1, TLS cert ×1, no response ×1).
All 18 then loaded successfully through the independent fetcher, each with a
title matching its proverb, except arabicterminology.com (proverb-019), which
blocks both fetchers; its site root loads fine and web search returns the exact
proverb page with the verbatim title, so the page exists and is on-topic.

| URL | Node | Independent check |
|---|---|---|
| wordyguru.com (proverb-114, Thai) | 403 | LIVE, on-topic |
| jagokata.com (proverb-115, Indonesian) | 403 | LIVE, on-topic |
| cvc.cervantes.es Par=58835 (proverb-117) | 404 | LIVE: "Quem tudo quer, tudo perde" |
| gsas.harvard.edu (proverb-126) | 403 | LIVE, on-topic |
| decodetamil.com (proverb-127) | TLS error | LIVE, on-topic |
| daltai.com (proverb-132, Irish) | 403 | LIVE, **content verbatim** (below) |
| shandongaeltacht.ie (proverb-132) | 403 | LIVE, on-topic |
| rmg.co.uk sankofa (proverb-133) | 403 | LIVE, **content verbatim** (below) |
| norfolkblackhistorymonth.org.uk (proverb-133) | 525 | LIVE, on-topic |
| languagehobo.com (proverb-135, Basque) | 403 | LIVE, on-topic |
| albanica.al (proverb-137) | 403 | LIVE, on-topic |
| ucl.ac.uk/atlas/lithuanian (proverb-140) | 403 | LIVE, on-topic |
| archive.grunwald.ca (proverb-s1-07) | 403 | LIVE, on-topic |
| cvc.cervantes.es Par=58914 (proverb-s1-08) | 404 | LIVE: page title IS the proverb, verbatim |
| sabq.org/article/7CyEoem (proverb-016) | 403 | LIVE: title quotes the proverb verbatim |
| alkhaleej.ae (proverb-016) | 403 | LIVE, on-topic |
| idiomingo.com (proverb-016) | 429 | LIVE, on-topic |
| arabicterminology.com (proverb-019) | 403 / CRAWL_NOT_FOUND | Site LIVE; exact proverb page confirmed via web search, title verbatim |

## Content-verbatim confirmations (priority records)

- **proverb-132** (daltai.com): page carries "Is maith an scáthán súil charad"
  and the gloss "A friend's eye is a good mirror." — matches the record verbatim.
- **proverb-133** (rmg.co.uk): page quotes "Se wo were fi na wosan kofa a yenkyi"
  verbatim and glosses it "It is not wrong to go back for that which you have
  forgotten". The record's translation "It is not taboo to go back and fetch what
  you forgot" is the widely used alternate rendering of the same line; the Akan
  original matches exactly.
- **proverb-s1-08** (cvc.cervantes.es, CVC Refranero Multilingüe): the page is the
  refranero entry titled "La verdad, como el aceite, quedan encima siempre." —
  verbatim. (The other Cervantes URL, proverb-117 Par=58835, is a different entry,
  "Quem tudo quer, tudo perde", also live.)
- **proverb-016** (sabq.org): article title quotes the proverb verbatim
  ("اللي ما يعرف الصقر يشويه"); alkhaleej.ae and idiomingo.com pages are on-topic.
- **proverb-019** (arabicterminology.com): page confirmed via web search; title is
  the proverb verbatim ("بِيرْ تِشْرَبْ مِنُّهْ مَا تِرْمِيشْ فِيهْ حَجَرْ").

## Status

- Every record keeps at least 2 sources that open in a normal browser; 14 records
  had looked under-2 only because scripts get blocked.
- `reviewStatus` in `src/server/mystery/book/content.json` is left at `draft`:
  flipping it is the content owner's call (Sanad's workflow), and 42 records were
  not content-re-read in this pass. This document is the evidence for that review.
- Checker caveat to keep: 403/404 from `book-check.mjs` means "blocked for
  scripts", never "dead", until confirmed through a second fetch path.
