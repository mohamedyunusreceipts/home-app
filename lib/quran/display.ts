// Screen-only clean-up of the dataset's tanween encoding. Client-safe.
//
// The dataset follows the encoding used by the King Fahd Complex fonts, where a
// *staggered* tanween (printed when the noon merges or is hidden) is stored as
// tanween + a small meem character: fathatayn/dammatayn + U+06ED, and
// kasratayn + U+06E2. Those fonts draw it as staggered tanween. Amiri draws a
// real little meem instead, which a learner would misread as the iqlab sign.
//
// Unicode has dedicated characters for exactly those shapes (U+08F0–08F2), and
// Amiri supports them. The true iqlab signs — the *other* pairings — are left
// alone. No letter or vowel changes, and the dataset itself is never edited.
// tests/unit/quran/display.test.ts proves the split over the whole text.

const STAGGERED: Record<string, string> = {
  '\u064B\u06ED': '\u08F0',
  '\u064C\u06ED': '\u08F1',
  '\u064D\u06E2': '\u08F2',
}

export function forDisplay(arabic: string): string {
  return arabic.replace(/[\u064B\u064C]\u06ED|\u064D\u06E2/g, (pair) => STAGGERED[pair] ?? pair)
}

/** True for a real word; false for a stop sign or section mark standing alone. */
export function isWordToken(token: string): boolean {
  return /[\u0621-\u064A\u0671]/.test(token)
}

/** The whitespace tokens of an ayah: words, plus any stop signs between them. */
export function tokens(arabic: string): string[] {
  return arabic.trim().split(/\s+/)
}
