/** How a daily option is shown BEFORE the answer. The country is hidden until the result so it cannot be
 *  matched against the case region (a shortcut that skips the clues). The Coptic month window stays because
 *  it is the information a player needs to match a date clue. Pure functions so they can be tested. */
export const COPTIC_PREFIX = 'Egypt (Coptic calendar lore). ';

/** The month window ("Month of Babah: about 11 Oct to 9 Nov") or null when the origin is only a country. */
export function monthNote(origin: string): string | null {
  return origin.startsWith(COPTIC_PREFIX) ? origin.slice(COPTIC_PREFIX.length) : null;
}

/** Splits `ARABIC - "English translation"` so each language gets its own line and direction. */
export function splitProverb(text: string): { ar: string; en: string } | null {
  const m = /^(.*?[\u0600-\u06FF].*?)\s+-\s+"(.+)"$/s.exec(text);
  return m && /[\u0600-\u06FF]/.test(m[1]!) ? { ar: m[1]!.trim(), en: m[2]!.trim() } : null;
}
