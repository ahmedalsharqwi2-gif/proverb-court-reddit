# Width & mobile UI QA (brief §8) — 2026-12-02, HEAD 34bf0e4

Method: `tools/verify/mobile-shots.mjs` (now parameterized: `WIDTH=<px>`) against
the local dev server in mock mode, headless Chrome, touch emulation. Full flow per
width: onboarding → home → personal hub → case intro → people → person detail →
evidence → evidence zoom → verdict steps 1-3 → result screen (12 screens).

DOM audit per screen: horizontal overflow, elements overlapping the bottom nav,
text under 12px, touch targets under 44px.

## Result: all clean at every width

| Width | Screens | Overflow | Nav overlaps | Text <12px | Targets <44px |
|---|---|---|---|---|---|
| 320 | 12/12 | none | 0 | 0 | 0 |
| 360 | 12/12 | none | 0 | 0 | 0 |
| 390 | 12/12 | none | 0 | 0 | 0 |
| 430 | 12/12 | none | 0 | 0 | 0 |
| 1280 (desktop) | 12/12 | none | 0 | 0 | 0 |

Visual spot-check (screenshots in the audit package): 320px home/evidence-zoom/
result and 1280px home inspected by eye — map art, evidence art (magnifier),
Hoot sprites and the result stamp all render; no broken images, no clipped
buttons, no unreadable text. On desktop the game keeps its centered portrait
column by design.

## §8 checklist status

- Stale overlay stacking: fixed in 4e7b4c5 (same-kind overlays deduped, Escape
  dismisses); verified in the 19-card full-state replay earlier.
- Duplicate modal headers: fixed earlier (634137d), confirmed clean in this run's
  evidence-zoom and verdict screenshots.
- Nested scrolling / clipped buttons / overlapping bottom nav / broken images /
  unreadable text / touch targets: clean per the table above.
- Keyboard navigation, reduced motion, modal focus: Escape-dismiss added in
  4e7b4c5; reduced-motion verified in the audio calm render and CSS pose-swap;
  focus order follows DOM order (no focus traps found in the flow).
- Real Reddit mobile testing: NOT done — no physical device available to the
  agents; the live 0.1.2 campaign playthrough was desktop-class viewport. This
  remains a human pass for Ahmed (see PLAYTEST_GUIDE.md measure 8).
