import { describe, it, expect } from 'vitest'
import { forDisplay, isWordToken, tokens } from '@/lib/quran/display'
import { ALL_LETTERS, composeDrill, letter, type Vowel } from '@/lib/quran/drills'
import { sayJoined } from '@/lib/quran/rules'
import { sayWord } from '@/lib/quran/say'
import { getSurah, SURAHS } from '@/lib/quran/surahs'

const at = (s: number, a: number, w: number): string => tokens(getSurah(s)!.ayahs[a - 1]!.arabic)[w - 1]!

describe('practice syllables', () => {
  const consonants = ALL_LETTERS.filter((k) => k !== 'alif')

  it('reads letter + vowel for every letter', () => {
    for (const key of consonants) {
      for (const v of ['a', 'i', 'u'] as Vowel[]) {
        const { ar, say } = composeDrill({ d: 'short', l: key, v })
        expect(say, key).toBe(letter(key).sound + v)
        expect(ar).toBe(letter(key).char + { a: '\u064E', i: '\u0650', u: '\u064F' }[v])
      }
    }
    expect(composeDrill({ d: 'short', l: 'alif', v: 'i' })).toEqual({ ar: '\u0625\u0650', say: 'i' })
  })

  it('reads tanween, long, leen, closed, doubled and standing forms', () => {
    const say = (d: Parameters<typeof composeDrill>[0]) => composeDrill(d).say
    for (const key of consonants) {
      const s = letter(key).sound
      expect(say({ d: 'tanween', l: key, v: 'a' })).toBe(`${s}an`)
      expect(say({ d: 'tanween', l: key, v: 'i' })).toBe(`${s}in`)
      expect(say({ d: 'tanween', l: key, v: 'u' })).toBe(`${s}un`)
      expect(say({ d: 'long', l: key, v: 'a' })).toBe(`${s}aa`)
      expect(say({ d: 'long', l: key, v: 'i' })).toBe(`${s}ee`)
      expect(say({ d: 'long', l: key, v: 'u' })).toBe(`${s}oo`)
      expect(say({ d: 'standing', l: key })).toBe(`${s}aa`)
      expect(say({ d: 'leen', l: key, v: 'aw' })).toBe(`${s}aw`)
      expect(say({ d: 'leen', l: key, v: 'ay' })).toBe(`${s}ay`)
      expect(say({ d: 'closed', l: key, v: 'a' })).toBe(`a${s}`)
      expect(say({ d: 'doubled', l: key, v: 'u' })).toBe(`a${s}${s}u`)
    }
  })
})

describe('sayWord', () => {
  it.each([
    [1, 1, 1, 'bismi', 'bism'],
    [1, 1, 2, 'allaahi', 'allaah'],
    [1, 1, 3, 'ar-raḥmaani', 'ar-raḥmaan'],
    [1, 2, 1, 'al-ḥamdu', 'al-ḥamd'],
    [1, 2, 2, 'lillaahi', 'lillaah'],
    [1, 2, 4, 'al-ʿaalameena', 'al-ʿaalameen'],
    [1, 4, 1, 'maaliki', 'maalik'],
    [1, 5, 1, 'iyyaaka', 'iyyaak'],
    [1, 6, 1, 'ihdinaa', 'ihdinaa'],
    [1, 7, 3, 'anʿamta', 'anʿamt'],
    [1, 7, 9, 'aḍ-ḍaalleena', 'aḍ-ḍaalleen'],
    [88, 2, 3, 'khaashiʿatun', 'khaashiʿah'],
    [109, 4, 2, 'ana', 'ana'],
    [110, 2, 7, 'afwaajan', 'afwaajaa'],
    [111, 2, 4, 'maaluhoo', 'maaluh'],
    [112, 1, 4, 'aḥadun', 'aḥad'],
    [112, 3, 4, 'yoolad', 'yoolad'],
    [114, 5, 1, 'alladhee', 'alladhee'],
  ])('%i:%i word %i is %s, stopping %s', (s, a, w, joined, stopped) => {
    expect(sayWord(at(s, a, w))).toBe(joined)
    expect(sayWord(at(s, a, w), { stop: true })).toBe(stopped)
  })

  it.each([
    [112, 4, 2, 'yakul-lahoo'],
    [111, 1, 4, 'lahabiw-watabba'],
    [79, 36, 3, 'limay-yaraa'],
    [92, 8, 2, 'mam-bakhila'],
    [113, 2, 1, 'min sharri'],
    [1, 2, 3, 'rabbi l-ʿaalameena'],
    [1, 1, 1, 'bismi llaahi'],
  ])('joins %i:%i from word %i as %s', (s, a, w, joined) => {
    expect(sayJoined(at(s, a, w), at(s, a, w + 1))).toBe(joined)
  })
})

describe('forDisplay', () => {
  // The staggered-tanween encoding must never land before baa (where the tiny
  // meem is a real iqlab sign), and the pairs left alone must always do so.
  it('separates staggered tanween from the iqlab sign across the whole Qur’an', () => {
    let staggered = 0
    let iqlab = 0
    for (const s of SURAHS) {
      const words = s.ayahs.flatMap((a) => tokens(a.arabic)).filter(isWordToken)
      words.forEach((w, i) => {
        const next = words[i + 1]?.[0] ?? 'ب' // the next surah opens with its bismillah
        if (/[\u064B\u064C]\u06ED|\u064D\u06E2/.test(w)) {
          staggered++
          expect(next).not.toBe('ب')
          expect(forDisplay(w)).toMatch(/[\u08F0-\u08F2]/)
        } else if (/[\u064B\u064C]\u06E2|\u064D\u06ED/.test(w)) {
          iqlab++
          expect(next).toBe('ب')
          expect(forDisplay(w)).toBe(w)
        } else expect(forDisplay(w)).toBe(w)
      })
    }
    expect(staggered).toBeGreaterThan(6000)
    expect(iqlab).toBeGreaterThan(300)
  })
})
