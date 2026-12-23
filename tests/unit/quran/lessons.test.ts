import { describe, it, expect } from 'vitest'
import { isWordToken, tokens } from '@/lib/quran/display'
import type { Block, Lesson, WordRef } from '@/lib/quran/lesson-types'
import { LESSONS, STAGES, countDone, getLesson, nextLesson } from '@/lib/quran/lessons'
import { HEAR_LETTER, refPair, refWords, resolveLesson, wordAudioUrl } from '@/lib/quran/resolve-lesson'
import { allahWeight, articleKind, meemRule, noonRule, raaWeight } from '@/lib/quran/rules'
import { ALL_LETTERS, letter } from '@/lib/quran/drills'
import { getSurah, LEVELS } from '@/lib/quran/surahs'

const lesson = (id: string): Lesson => getLesson(id)!.lesson
const idAt = (i: number): string => LESSONS.at(i)!.id
const arabic = (s: number, a: number): string => getSurah(s)!.ayahs[a - 1]!.arabic

function wordRefs(l: Lesson): WordRef[] {
  const fromBlocks = l.blocks.flatMap((b) =>
    b.kind === 'words' || b.kind === 'stops' ? b.words.map((w) => w.ref) : [],
  )
  const fromCheck = l.check.flatMap((q) => [
    ...('ref' in q ? [q.ref] : []),
    ...(q.q === 'read-word' ? q.others : []),
  ])
  return [...fromBlocks, ...fromCheck]
}

/** The words listed under one block title. */
function under(l: Lesson, title: string): [string, ...string[]][] {
  const block = l.blocks.find((b) => b.title === title) as Extract<Block, { kind: 'words' }>
  return block.words.map((w) => refWords(w.ref))
}

describe('course shape', () => {
  it('has 24–30 lessons with unique, URL-safe ids', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(24)
    expect(LESSONS.length).toBeLessThanOrEqual(30)
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const l of LESSONS) expect(l.id).toMatch(/^[a-z0-9-]+$/)
  })

  it('does not reuse an id already saved by the older level pages', () => {
    const old = new Set(LEVELS.map((l) => l.lessonId))
    for (const l of LESSONS) expect(old.has(l.id)).toBe(false)
  })

  it('runs through the stages in order and fills every stage', () => {
    const stages = LESSONS.map((l) => l.stage)
    expect(stages).toEqual([...stages].sort((a, b) => a - b))
    expect([...new Set(stages)]).toEqual(STAGES.map((s) => s.stage))
  })

  it('gives every lesson an explanation, practice and 3–5 questions', () => {
    for (const l of LESSONS) {
      expect(l.explain.length, l.id).toBeGreaterThan(0)
      expect(l.blocks.length, l.id).toBeGreaterThan(0)
      expect(l.check.length, l.id).toBeGreaterThanOrEqual(3)
      expect(l.check.length, l.id).toBeLessThanOrEqual(5)
      expect(l.minutes, l.id).toBeGreaterThan(0)
    }
  })

  it('contains no Qur’anic words in the lesson prose', () => {
    // Three or more Arabic letters in a row would be a typed word.
    expect(JSON.stringify(LESSONS)).not.toMatch(/[\u0621-\u0652\u0670\u0671]{3,}/)
  })
})

describe('references', () => {
  it('every word reference resolves to real words in the dataset', () => {
    let n = 0
    for (const l of LESSONS) {
      for (const ref of wordRefs(l)) {
        const [s, a, from, to = from] = ref
        const expected = arabic(s, a).split(/\s+/).slice(from - 1, to)
        expect(refWords(ref), `${l.id} ${ref.join(':')}`).toEqual(expected)
        n++
      }
    }
    expect(n).toBeGreaterThan(200)
  })

  it('every ayah range resolves, word for word', () => {
    for (const l of LESSONS) {
      const ranges = [
        ...l.blocks.flatMap((b) => (b.kind === 'ayahs' ? [b.ayahs] : [])),
        ...(l.listen ? [l.listen] : []),
      ]
      for (const r of ranges) {
        expect(r.to).toBeGreaterThanOrEqual(r.from)
        expect(getSurah(r.surah)!.ayahs.length).toBeGreaterThanOrEqual(r.to)
      }
    }
  })

  it('rejects references that do not exist', () => {
    expect(() => refWords([112, 1, 5])).toThrow()
    expect(() => refWords([112, 9, 1])).toThrow()
    expect(() => refWords([110, 3, 5])).toThrow() // a stop sign, not a word
    expect(() => refPair([112, 1, 1])).toThrow()
  })

  it('plays each letter in a word that really has it', () => {
    for (const key of [...ALL_LETTERS, 'hamza'] as const) {
      const [word] = refWords(HEAR_LETTER[key])
      if (key === 'alif') expect(word).toMatch(/^[أإا]/)
      else expect(word.includes(letter(key).char), key).toBe(true)
    }
  })

  it('offers word audio only where the numbering is dependable', () => {
    expect(wordAudioUrl(1, 1, 1)).toBe('https://audio.qurancdn.com/wbw/001_001_001.mp3')
    expect(wordAudioUrl(110, 3, 1)).toBeNull() // has a stop sign
    expect(wordAudioUrl(1, 1, 5)).toBeNull()
    for (const l of LESSONS) {
      for (const [s, a] of wordRefs(l)) {
        const parts = tokens(arabic(s, a))
        expect(wordAudioUrl(s, a, 1) === null).toBe(!parts.every(isWordToken))
      }
    }
  })
})

describe('resolved lessons', () => {
  it('resolves every lesson, with no blank text', () => {
    for (const l of LESSONS) {
      const view = resolveLesson(l)
      expect(view.blocks).toHaveLength(l.blocks.length)
      for (const b of view.blocks) {
        const tiles = b.kind === 'tiles' ? b.tiles : b.kind === 'groups' ? b.groups.flatMap((g) => g.tiles) : []
        for (const t of tiles) {
          expect(t.ar, l.id).not.toBe('')
          expect(t.say, `${l.id} ${t.ar}`).not.toBe('')
        }
        if (b.kind === 'tiles') expect(new Set(b.tiles.map((t) => t.id)).size, `${l.id} ${b.title}`).toBe(b.tiles.length)
      }
    }
  })

  it('every question has one right answer among distinct options', () => {
    for (const l of LESSONS) {
      for (const q of resolveLesson(l).check) {
        if (q.kind === 'reveal') {
          expect(q.answer.length).toBeGreaterThan(0)
          continue
        }
        expect(q.options.length, l.id).toBeGreaterThanOrEqual(2)
        expect(new Set(q.options).size, `${l.id}: ${q.options.join(' | ')}`).toBe(q.options.length)
        expect(q.options.filter((o) => o === q.answer), l.id).toHaveLength(1)
      }
    }
  })

  it('shows the full ayah, word for word, in guided reading', () => {
    for (const l of LESSONS.filter((x) => x.stage === 6)) {
      const ayahs = resolveLesson(l).blocks.flatMap((b) => (b.kind === 'ayahs' ? b.ayahs : []))
      expect(ayahs.length).toBeGreaterThan(0)
      for (const a of ayahs) {
        const parts = tokens(arabic(a.surah, a.ayah))
        expect(a.words).toHaveLength(parts.filter(isWordToken).length)
      }
    }
  })
})

describe('examples really show what the lesson teaches', () => {
  const SHORT = '\u064E\u064F\u0650'
  const flat = (id: string, title: string) => under(lesson(id), title).flat()

  it('first words use only the three short vowels', () => {
    for (const title of ['All fat-ha', 'Mixed vowels']) {
      for (const w of flat('first-words', title)) expect(w).toMatch(new RegExp(`^([\u0621-\u064A][${SHORT}])+$`))
    }
    for (const w of flat('first-words', 'All fat-ha')) expect(w).not.toMatch(/[\u064F\u0650]/)
  })

  it('tanween words use only short vowels and a final tanween', () => {
    for (const w of flat('tanween', 'From the Qur’an')) {
      expect(w).toMatch(new RegExp(`^([\u0621-\u064A][${SHORT}])+[\u0621-\u064A][\u064B-\u064D][\u06E2\u06ED]?\u0627?$`))
    }
  })

  it('madd words have a long vowel and nothing not yet taught', () => {
    for (const w of flat('madd-letters', 'From the Qur’an')) {
      expect(w).toMatch(/\u064E\u0627|\u0650\u064A(?!\u0652)|\u064F\u0648(?!\u0652)/)
      expect(w).not.toMatch(/[\u0651\u0652\u0653\u0670\u06E5\u06E6]/)
    }
  })

  it('leen words have waw or yaa with sukoon after a fat-ha', () => {
    for (const w of flat('leen-letters', 'From the Qur’an')) expect(w).toMatch(/\u064E[\u0648\u064A]\u0652/)
  })

  it('sukoon words have a sukoon, no bounce letter and no shaddah', () => {
    for (const w of flat('sukoon', 'From the Qur’an')) {
      expect(w).toMatch(/\u0652/)
      expect(w).not.toMatch(/[قطبجد]\u0652|\u0651/)
    }
  })

  it('qalqalah words bounce, joined or when stopped on', () => {
    for (const w of flat('qalqalah', 'In the middle or at the end')) expect(w).toMatch(/[قطبجد]\u0652/)
    for (const id of ['qalqalah', 'read-falaq']) {
      const stops = lesson(id).blocks.find((b) => b.kind === 'stops')!
      if (stops.kind !== 'stops') throw new Error('unreachable')
      for (const { ref } of stops.words) expect(refWords(ref)[0]).toMatch(/[قطبجد][\u064B-\u0650]$/)
    }
  })

  it('shaddah words have a shaddah; the hum group has it on noon or meem', () => {
    for (const w of flat('shaddah', 'From the Qur’an')) expect(w.slice(1)).toMatch(/\u0651/)
    for (const w of flat('shaddah', 'Hum for two counts')) expect(w).toMatch(/[نم]\u0651/)
  })

  it('standing vowels are really there', () => {
    for (const w of flat('standing-vowels', 'Standing alif in words')) expect(w).toContain('\u0670')
    for (const w of flat('standing-vowels', 'Small waw and small yaa')) expect(w).toMatch(/[\u06E5\u06E6]/)
  })

  it('longer madd examples are followed by a hamza or a shaddah', () => {
    for (const w of flat('long-madd', 'Hamza in the same word')) expect(w).toMatch(/\u0653[ءأإئؤ]/)
    for (const [a, b] of under(lesson('long-madd'), 'Hamza at the start of the next word')) {
      expect(a).toMatch(/\u0653$/)
      expect(b).toMatch(/^[ءأإ]/)
    }
    for (const w of flat('long-madd', 'Before a shaddah: six counts')) expect(w).toMatch(/\u0653[\u0621-\u064A]\u0651/)
  })

  it('files each noon example under the right rule', () => {
    const rules = (id: string, title: string) =>
      new Set(under(lesson(id), title).flatMap(([a, b]) => (b ? [noonRule(a, b)] : [])))
    expect(rules('noon-clear-merge', 'Clear')).toEqual(new Set(['clear']))
    expect(rules('noon-clear-merge', 'Merged with a hum')).toEqual(new Set(['merge-nasal']))
    expect(rules('noon-clear-merge', 'Merged with no hum')).toEqual(new Set(['merge-plain']))
    expect(rules('noon-change-hide', 'Changed to m')).toEqual(new Set(['change']))
    expect(rules('noon-change-hide', 'Hidden')).toEqual(new Set(['hide']))
    for (const [w] of under(lesson('noon-clear-merge'), 'Clear').filter((p) => p.length === 1)) {
      expect(w).toMatch(/ن\u0652[ءأإهعحغخ]/)
    }
    for (const [w] of under(lesson('noon-change-hide'), 'Hidden').filter((p) => p.length === 1)) {
      expect(w).toMatch(/ن[تثجدذزسشصضطظفقك]/)
    }
  })

  it('files each meem example under the right rule', () => {
    const rules = (title: string) => new Set(under(lesson('meem-sakin'), title).map(([a, b = '']) => meemRule(a, b)))
    expect(rules('Merged into meem')).toEqual(new Set(['merge']))
    expect(rules('Held softly before baa')).toEqual(new Set(['hide']))
    expect(rules('Clear')).toEqual(new Set(['clear']))
  })

  it('splits sun and moon words correctly', () => {
    for (const w of flat('sun-moon', 'The laam is heard')) expect(articleKind(w)).toBe('moon')
    for (const w of flat('sun-moon', 'The laam melts')) expect(articleKind(w)).toBe('sun')
    for (const [, b] of under(lesson('sun-moon'), 'Joined to the word before')) expect(b).toMatch(/^\u0671/)
    const kinds = lesson('sun-moon').blocks.flatMap((b) => (b.kind === 'letters' ? [b.letters] : []))
    expect(kinds.map((k) => k.length)).toEqual([14, 14])
    expect(new Set(kinds.flat()).size).toBe(28)
  })

  it('weighs Allah and raa correctly', () => {
    for (const title of ['Allah: heavy', 'Allah: light']) {
      for (const parts of under(lesson('allah-and-raa'), title)) {
        expect(parts.at(-1)).toMatch(/ل\u0650?ل\u0651/)
        // lillaah carries its own kasra on the first laam.
        const [first, second] = parts
        const before = second ? first : first.startsWith('\u0671') ? null : first.slice(0, 2)
        expect(allahWeight(before), parts.join(' ')).toBe(title.endsWith('heavy') ? 'heavy' : 'light')
      }
    }
    for (const w of flat('allah-and-raa', 'Raa: heavy')) expect(raaWeight(w), w).toBe('heavy')
    for (const w of flat('allah-and-raa', 'Raa: light')) expect(raaWeight(w), w).toBe('light')
  })
})

describe('progress', () => {
  it('starts at lesson 1', () => {
    expect(nextLesson([])?.number).toBe(1)
    expect(nextLesson(['level-1-letters'])?.number).toBe(1)
  })

  it('carries on after the lesson finished most recently', () => {
    expect(nextLesson([idAt(0)])?.number).toBe(2)
    expect(nextLesson([idAt(0), idAt(9)])?.number).toBe(11)
  })

  it('goes back for skipped lessons at the end, then finishes', () => {
    expect(nextLesson([idAt(0), idAt(-1)])?.number).toBe(2)
    expect(nextLesson(LESSONS.map((l) => l.id))).toBeNull()
  })

  it('counts only course lessons, once each', () => {
    expect(countDone(['level-1-letters', idAt(0), idAt(0)])).toBe(1)
  })
})
