// Turns fully-vowelled Uthmani text into a plain "how to say it" spelling.
//
// This is a reading aid for beginners, not a scholarly transliteration: long
// vowels are doubled (aa, ee, oo) the way they are usually written in South
// African madressah notes, and a dot under a letter marks the heavy twin
// (ṣ ḍ ṭ ẓ) or the breathy ḥ. The text itself always comes from the verified
// dataset or from the drill composer in ./drills — nothing here writes Arabic.

const SHADDA = '\u0651'
const SUKOON = '\u0652'
const FATHA = '\u064E'
const DAMMA = '\u064F'
const KASRA = '\u0650'
const TANWEEN: Record<string, string> = { '\u064B': 'an', '\u064C': 'un', '\u064D': 'in' }
const DAGGER_ALIF = '\u0670'
const SMALL_WAW = '\u06E5'
const SMALL_YAA = '\u06E6'
const SMALL_MEEM = '\u06E2'
/** Small circles that mark a written-but-silent letter. */
const SILENT = ['\u06DF', '\u06E0']
const TATWEEL = '\u0640'

const ALIF = '\u0627'
const ALIF_WASLA = '\u0671'
const LAAM = '\u0644'
const HAA = '\u0647'
const WAW = '\u0648'
const NOON = '\u0646'
const YAA = '\u064A'
const DOTLESS_YAA = '\u0649'
const TAA_MARBUTA = '\u0629'

/** Consonant sounds. Hamza in all its seats is the catch in "uh-oh" (ʾ). */
const SOUND: Record<string, string> = {
  '\u0621': 'ʾ', '\u0622': 'ʾ', '\u0623': 'ʾ', '\u0624': 'ʾ', '\u0625': 'ʾ', '\u0626': 'ʾ',
  '\u0628': 'b', '\u0629': 't', '\u062A': 't', '\u062B': 'th', '\u062C': 'j', '\u062D': 'ḥ',
  '\u062E': 'kh', '\u062F': 'd', '\u0630': 'dh', '\u0631': 'r', '\u0632': 'z', '\u0633': 's',
  '\u0634': 'sh', '\u0635': 'ṣ', '\u0636': 'ḍ', '\u0637': 'ṭ', '\u0638': 'ẓ', '\u0639': 'ʿ',
  '\u063A': 'gh', '\u0641': 'f', '\u0642': 'q', '\u0643': 'k', '\u0644': 'l', '\u0645': 'm',
  '\u0646': 'n', '\u0647': 'h', '\u0648': 'w', '\u0649': 'y', '\u064A': 'y',
}

interface Unit {
  base: string
  marks: string
}

const isBase = (ch: string) => (ch >= '\u0621' && ch <= '\u064A' && ch !== TATWEEL) || ch === ALIF_WASLA

function parse(word: string): Unit[] {
  const units: Unit[] = []
  for (const ch of word) {
    const last = units.at(-1)
    if (isBase(ch)) units.push({ base: ch, marks: '' })
    else if (last && ch !== TATWEEL) last.marks += ch
  }
  return units
}

const LONG: Record<string, string> = { a: 'aa', i: 'ee', u: 'oo' }

/**
 * Spell one Arabic word the way it sounds when said on its own.
 * `stop` gives the form used when you stop on the word: the last short vowel
 * goes quiet, "-an" becomes "aa", and taa marbuta becomes h.
 */
export function sayWord(word: string, { stop = false }: { stop?: boolean } = {}): string {
  const units = parse(word)
  const skeleton = units.map((u) => u.base).join('')
  const isAllah = skeleton.endsWith(LAAM + LAAM + HAA)
  let out = ''
  let vowel = '' // the short vowel still open for lengthening
  const lengthen = () => {
    if (vowel) out = out.slice(0, -1) + LONG[vowel]
    vowel = ''
  }

  units.forEach((u, i) => {
    const { base, marks } = u
    const has = (m: string) => marks.includes(m)
    const next = units[i + 1]
    const last = i === units.length - 1
    const voiced = [FATHA, DAMMA, KASRA, SUKOON, SHADDA, ...Object.keys(TANWEEN)].some(has)

    if (base === ALIF_WASLA) {
      vowel = ''
      if (i > 0 && out) return // joined to what came before: silent
      const article = next?.base === LAAM && (next.marks.includes(SHADDA) || !/[\u064E-\u0650]/.test(next.marks))
      if (article) out += 'a'
      else out += units[i + 2]?.marks.includes(DAMMA) ? 'u' : 'i'
      return
    }
    if (SILENT.some(has)) {
      vowel = ''
      return
    }
    if (!voiced) {
      // Carriers of a long vowel.
      if (has(DAGGER_ALIF) && (base === WAW || base === DOTLESS_YAA || base === YAA)) return lengthen()
      if (base === ALIF) return lengthen()
      if (base === WAW && vowel === 'u') return lengthen()
      if ((base === YAA || base === DOTLESS_YAA) && vowel === 'i') return lengthen()
      if (base === DOTLESS_YAA && vowel === 'a') return lengthen()
      // A bare letter before a shaddah melts into it.
      if (next?.marks.includes(SHADDA)) {
        vowel = ''
        return
      }
    }

    // ── A sounded consonant ─────────────────────────────────────────────────
    let sound = SOUND[base] ?? ''
    if (base === NOON && !voiced && has(SMALL_MEEM)) sound = 'm'
    if (base === TAA_MARBUTA && (stop && last)) sound = 'h'
    if (out === '' && sound === 'ʾ') sound = ''
    const prev = units[i - 1]
    const isArticle =
      prev?.base === LAAM && !/[\u064B-\u0651]/.test(prev.marks) && units[i - 2]?.base === ALIF_WASLA
    const double = has(SHADDA) && out !== ''
    // "al-" / "an-": keep the article visible.
    if (isArticle && !isAllah) out += double ? `${sound}-${sound}` : `-${sound}`
    else out += double ? sound + sound : sound

    vowel = has(FATHA) ? 'a' : has(KASRA) ? 'i' : has(DAMMA) ? 'u' : ''
    const tanween = Object.keys(TANWEEN).find(has)
    const nearEnd = last || (i === units.length - 2 && tanween && (next?.base === ALIF || next?.base === DOTLESS_YAA))
    if (tanween) {
      const spelt = TANWEEN[tanween]
      if (!stop || !nearEnd) out += spelt
      else if (spelt === 'an' && base !== TAA_MARBUTA) out += 'aa'
      vowel = ''
      return
    }
    if (has(SMALL_WAW) || has(SMALL_YAA)) {
      out += vowel
      if (stop && last) out = out.slice(0, -1)
      else lengthen()
      vowel = ''
      return
    }
    if (stop && last && !has(DAGGER_ALIF)) {
      vowel = ''
      return
    }
    out += vowel
    if (has(DAGGER_ALIF)) lengthen()
    else if (isAllah && base === LAAM && has(SHADDA)) lengthen()
  })
  return out
}
