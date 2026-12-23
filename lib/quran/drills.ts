// Practice syllables for the lessons, composed from the letter table.
// These are sound drills (ba, bi, bu …), not Qur'anic text. Client-safe.

import { LETTERS } from './basics'
import { sayWord } from './say'

/** Readable keys for LETTERS, in the same order. hh/tt/zz are the dotted twins. */
export const LETTER_KEYS = [
  'alif', 'ba', 'ta', 'tha', 'jeem', 'hha', 'kha', 'daal', 'dhaal', 'ra', 'zay', 'seen', 'sheen',
  'saad', 'daad', 'tta', 'zza', 'ayn', 'ghayn', 'fa', 'qaaf', 'kaaf', 'laam', 'meem', 'noon',
  'ha', 'waw', 'ya',
] as const

export type LetterKey = (typeof LETTER_KEYS)[number] | 'hamza'

const HAMZA = '\u0621'

/** Doubled vowels instead of bars: bā → baa, mīm → meem, nūn → noon. */
function plain(name: string): string {
  return name.replace(/ā/g, 'aa').replace(/ī/g, 'ee').replace(/ū/g, 'oo')
}

export interface LetterInfo {
  key: LetterKey
  char: string
  name: string
  sound: string
}

export function letter(key: LetterKey): LetterInfo {
  if (key === 'hamza') {
    return { key, char: HAMZA, name: 'hamza', sound: 'ʾ, the catch in “uh-oh”' }
  }
  const l = LETTERS[LETTER_KEYS.indexOf(key)]
  if (!l) throw new Error(`No letter ${key}`)
  return {
    key,
    char: l.letter,
    name: plain(l.name),
    sound: key === 'alif' ? 'no sound of its own; it carries a vowel' : l.translit,
  }
}

/** All 28 letters. */
export const ALL_LETTERS: readonly LetterKey[] = LETTER_KEYS

export type Vowel = 'a' | 'i' | 'u'

export const MARK = {
  a: '\u064E',
  i: '\u0650',
  u: '\u064F',
  an: '\u064B',
  in: '\u064D',
  un: '\u064C',
  sukoon: '\u0652',
  shaddah: '\u0651',
  standingAlif: '\u0670',
} as const

/** A single practice syllable, described rather than typed. */
export type Drill =
  | { d: 'short'; l: LetterKey; v: Vowel }
  | { d: 'tanween'; l: LetterKey; v: Vowel }
  | { d: 'long'; l: LetterKey; v: Vowel }
  | { d: 'standing'; l: LetterKey }
  | { d: 'leen'; l: LetterKey; v: 'aw' | 'ay' }
  /** A vowel closed by a letter with sukoon: ab, ib, ub. */
  | { d: 'closed'; l: LetterKey; v: Vowel }
  /** A letter with shaddah between two vowels: abba, abbi, abbu. */
  | { d: 'doubled'; l: LetterKey; v: Vowel }

const ALIF = '\u0627'
const WAW = '\u0648'
const YAA = '\u064A'

/** The opening vowel sits on an alif carrying hamza (below it for "i"). */
function seat(v: Vowel): string {
  return (v === 'i' ? '\u0625' : '\u0623') + MARK[v]
}

function base(l: LetterKey, v: Vowel): string {
  if (l === 'alif' || l === 'hamza') return v === 'i' ? '\u0625' : '\u0623'
  return letter(l).char
}

export function composeDrill(x: Drill): { ar: string; say: string } {
  let ar: string
  switch (x.d) {
    case 'short':
      ar = base(x.l, x.v) + MARK[x.v]
      break
    case 'tanween':
      ar =
        base(x.l, x.v) +
        MARK[x.v === 'a' ? 'an' : x.v === 'i' ? 'in' : 'un'] +
        (x.v === 'a' ? ALIF : '')
      break
    case 'long':
      ar = letter(x.l).char + MARK[x.v] + { a: ALIF, i: YAA, u: WAW }[x.v]
      break
    case 'standing':
      ar = letter(x.l).char + MARK.a + MARK.standingAlif
      break
    case 'leen':
      ar = letter(x.l).char + MARK.a + (x.v === 'aw' ? WAW : YAA) + MARK.sukoon
      break
    case 'closed':
      ar = seat(x.v) + letter(x.l).char + MARK.sukoon
      break
    case 'doubled':
      ar = seat('a') + letter(x.l).char + MARK.shaddah + MARK[x.v]
      break
  }
  return { ar, say: sayWord(ar) }
}
