// Small, testable versions of the basic recitation rules (Hafs). They label the
// lesson examples and work out quiz answers, so an example can't be filed under
// the wrong rule. Client-safe; takes text, never supplies it.

import { sayWord } from './say'

const TANWEEN = /[\u064B-\u064D][\u06E2\u06ED]?[\u0627\u0649]?$/
const NOON_SAKIN = /\u0646[\u0652\u06E2]?$/
const MEEM_SAKIN = /\u0645\u0652?$/

const THROAT = 'ءأإآهعحغخ'
const MERGE_WITH_NASAL = 'ينمو'
const MERGE_PLAIN = 'لر'
const SUN = 'تثدذرزسشصضطظلن'

export type NoonRule = 'clear' | 'merge-nasal' | 'merge-plain' | 'change' | 'hide'
export type MeemRule = 'clear' | 'merge' | 'hide'

export const NOON_RULE_NAMES: Record<NoonRule, string> = {
  clear: 'Clear (izhaar)',
  'merge-nasal': 'Merge with a nasal hum (idghaam)',
  'merge-plain': 'Merge with no hum (idghaam)',
  change: 'Change to m (iqlaab)',
  hide: 'Hide with a nasal hum (ikhfaa)',
}

export const MEEM_RULE_NAMES: Record<MeemRule, string> = {
  clear: 'Clear',
  merge: 'Merge into the next meem',
  hide: 'Hide softly before baa',
}

/** What happens to a final noon sakin or tanween before the next word. */
export function noonRule(first: string, next: string): NoonRule | null {
  if (!TANWEEN.test(first) && !NOON_SAKIN.test(first)) return null
  const n = next.charAt(0)
  if (THROAT.includes(n)) return 'clear'
  if (MERGE_WITH_NASAL.includes(n)) return 'merge-nasal'
  if (MERGE_PLAIN.includes(n)) return 'merge-plain'
  if (n === 'ب') return 'change'
  if (n === '\u0671') return null // tanween before a joining alif is its own topic
  return 'hide'
}

/** What happens to a final meem sakin before the next word. */
export function meemRule(first: string, next: string): MeemRule | null {
  if (!MEEM_SAKIN.test(first)) return null
  return next.startsWith('م') ? 'merge' : next.startsWith('ب') ? 'hide' : 'clear'
}

/** Whether the laam of "al-" is heard (moon letter) or melts (sun letter). */
export function articleKind(word: string): 'moon' | 'sun' | null {
  const m = word.match(/\u0671\u0644\u0652?([\u0621-\u064A])/)
  if (!m?.[1]) return null
  return SUN.includes(m[1]) ? 'sun' : 'moon'
}

/** Weight of the laam in Allah's name, from the vowel just before it. */
export function allahWeight(first: string | null): 'heavy' | 'light' {
  return first !== null && /\u0650$/.test(first) ? 'light' : 'heavy'
}

/**
 * Weight of the first raa in a word: its own vowel decides, or the vowel before
 * it when it has sukoon. (The few exceptions are left to a teacher.)
 */
export function raaWeight(word: string): 'heavy' | 'light' | null {
  const at = word.indexOf('ر')
  if (at < 0) return null
  const own = word.slice(at + 1).match(/^\u0651?([\u064B-\u0650])/)
  if (own?.[1]) return '\u0650\u064D'.includes(own[1]) ? 'light' : 'heavy'
  const before = word.slice(0, at).match(/([\u064E-\u0650])[^\u064B-\u0652]*$/)
  return before ? (before[1] === '\u0650' ? 'light' : 'heavy') : null
}

/** Spell two neighbouring words the way they sound joined. */
export function sayJoined(first: string, next: string): string {
  let a = sayWord(first)
  let b = sayWord(next)
  if (next.startsWith('\u0671')) {
    // The joining alif is silent, and a long vowel before it is shortened.
    a = a.replace(/aa$/, 'a').replace(/ee$/, 'i').replace(/oo$/, 'u')
    b = b.replace(/^[aiu]/, '')
    return `${a} ${b}`
  }
  const rule = noonRule(first, next)
  const opening = b.match(/^(sh|th|dh|kh|gh|[^aiu])/)?.[1] ?? ''
  if (rule === 'merge-nasal' || rule === 'merge-plain') return `${a.slice(0, -1)}${opening}-${b}`
  if (rule === 'change') return `${a.slice(0, -1)}m-${b}`
  return `${a} ${b}`
}
