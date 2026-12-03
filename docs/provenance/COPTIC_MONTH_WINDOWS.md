# Coptic month windows shown on daily options

Source: Wikipedia, "Coptic calendar", table of months (https://en.wikipedia.org/wiki/Coptic_calendar), read 2026-12-03. The article says the Coptic year starts on 1 Thout, which "for 1900 to 2099 ... coincides with the Gregorian Calendar's 11 September, or 12 September before a leap year", and that the Coptic calendar has 12 months of 30 days plus a short month of 5 days (6 in leap years).
This is a general reference, not one of the proverb sources. It was used only for the date windows. The proverbs and their meanings come from the sources recorded in each case.

| Month (as shown in the game) | Window used | Wikipedia table (non-shifted years) |
|---|---|---|
| Tout | 11 Sep to 10 Oct | 11 September – 10 October |
| Babah | 11 Oct to 9 Nov | 11 October – 9 November |
| Hathor | 10 Nov to 9 Dec | 10 November – 9 December |
| Kiahk | 10 Dec to 8 Jan | 10 December – 8 January |
| Touba | 9 Jan to 7 Feb | 9 January – 7 February |
| Amshir | 8 Feb to 9 Mar | 8 February – 9 March |
| Baramhat | 10 Mar to 8 Apr | 10 March – 8 April |
| Baramouda | 9 Apr to 8 May | 9 April – 8 May (computed from the 30-day rule; the row was not in the text fetched) |
| Bashans | 9 May to 7 Jun | 9 May – 7 June |
| Baouna (Paoni) | 8 Jun to 7 Jul | 8 June – 7 July |
| Epip | not used | 8 July – 6 August |
| Misra (Mesori) | 7 Aug to 5 Sep | 7 August – 5 September |

## Leap years
The windows are labelled "about" because they move by one day in some years. In the Gregorian year before a leap year, the Coptic new year falls on 12 September, so Tout through Amshir start one day later until 29 February. Example: in 2027 (before the leap year 2028) Tout starts on 12 September. The table is computed as above for 2025 to 2027 and matches the windows in the game for 2026-27 (a year that does not precede a leap year).
Spellings differ between sources (Hathor/Hatour, Misra/Mesori, Baouna/Paoni). The game follows the spelling used in the cited press sources.
A test (src/shared/coptic-windows.test.ts) checks every window in cases.json against this table.
