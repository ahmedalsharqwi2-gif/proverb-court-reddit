
## v0.2.0 (after the contest): Arabic and English

Status: planned only. Nothing in v0.1.5 is bilingual and no submission text may say it is.

Plan
1. Language layer: one `t(key)` lookup for UI strings, English default, per-player language saved by username (same pattern as the tutorial flag), EN/AR toggle, `lang` and `dir` set on the document.
2. RTL pass on every screen (header, progress dots, bars, stamps, Hoot and gavel placement, arrows, lists), checked with screenshots in both directions.
3. UI and tutorial strings first, then the 30 daily cases, then the investigation and campaign cases and their generator templates.
4. Content rules: keep the original Arabic proverbs exactly as they are, do not invent proverbs, origins or translations, translate meaning for clues and explanations (not word for word), and keep case ids, option ids, answer ids and order unchanged so stored player progress is unaffected. A native speaker reviews all Arabic text before release.
5. Tests: id parity between languages, saved-language persistence, RTL layout checks, no change to progress or scoring when the language changes.

Size (unmeasured estimate): about 4,900 words in 30 dailies, about 138,000 words in investigation files, several hundred UI strings.
