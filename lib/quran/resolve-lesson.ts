// SERVER-ONLY: turns a lesson's references into text, sounds and quiz answers
// using the verified dataset (./surahs pulls in the 3.6 MB JSON). Pages call this
// and pass the small result to client components.

import { letterForms } from './basics'
import { forDisplay, isWordToken, tokens } from './display'
import { composeDrill, letter, type Drill, type LetterKey } from './drills'
import type {
  AyahRef,
  AyahView,
  Block,
  BlockView,
  Lesson,
  LessonView,
  Question,
  QuestionView,
  Sound,
  Tile,
  WordRef,
} from './lesson-types'
import {
  allahWeight,
  articleKind,
  MEEM_RULE_NAMES,
  meemRule,
  NOON_RULE_NAMES,
  noonRule,
  raaWeight,
  sayJoined,
} from './rules'
import { sayWord } from './say'
import { audioUrl, getSurah } from './surahs'

/** A word from the short surahs (or close to them) that uses each letter. */
export const HEAR_LETTER: Record<LetterKey, WordRef> = {
  alif: [112, 1, 4],
  ba: [1, 1, 1],
  ta: [111, 1, 1],
  tha: [78, 5, 1],
  jeem: [110, 1, 2],
  hha: [113, 5, 5],
  kha: [113, 2, 4],
  daal: [109, 6, 4],
  dhaal: [111, 3, 3],
  ra: [1, 2, 3],
  zay: [99, 1, 2],
  seen: [105, 4, 4],
  sheen: [113, 2, 2],
  saad: [1, 7, 1],
  daad: [100, 1, 2],
  tta: [105, 3, 3],
  zza: [94, 3, 3],
  ayn: [111, 2, 3],
  ghayn: [1, 7, 5],
  fa: [113, 4, 4],
  qaaf: [112, 1, 1],
  kaaf: [111, 2, 6],
  laam: [112, 3, 1],
  meem: [114, 2, 1],
  noon: [110, 1, 3],
  ha: [112, 1, 2],
  waw: [113, 3, 5],
  ya: [112, 3, 2],
  hamza: [110, 1, 2],
}

const pad = (n: number) => String(n).padStart(3, '0')

/**
 * Word-by-word recordings (Quran.com). Files are numbered by word, and that
 * numbering was checked against the dataset for every ayah without stop signs.
 * Where a stop sign stands between words the published numbering is
 * inconsistent, so those ayahs get no word audio: wrong audio is worse than none.
 */
export function wordAudioUrl(surah: number, ayah: number, word: number): string | null {
  const parts = ayahTokens(surah, ayah)
  if (!parts.every(isWordToken) || word < 1 || word > parts.length) return null
  return `https://audio.qurancdn.com/wbw/${pad(surah)}_${pad(ayah)}_${pad(word)}.mp3`
}

function getAyah(surah: number, ayah: number) {
  const found = getSurah(surah)?.ayahs.find((a) => a.number === ayah)
  if (!found) throw new Error(`No ayah ${surah}:${ayah} in the dataset`)
  return found
}

function ayahTokens(surah: number, ayah: number): string[] {
  return tokens(getAyah(surah, ayah).arabic)
}

/** The dataset's own text for a reference, one entry per word. */
export function refWords(ref: WordRef): [string, ...string[]] {
  const [surah, ayah, from, to = from] = ref
  const [first, ...rest] = ayahTokens(surah, ayah).slice(from - 1, to)
  if (!first || rest.length !== to - from || ![first, ...rest].every(isWordToken)) {
    throw new Error(`No word ${ref.join(':')} in the dataset`)
  }
  return [first, ...rest]
}

/** A reference to exactly two neighbouring words. */
export function refPair(ref: WordRef): [string, string] {
  const [first, second, extra] = refWords(ref)
  if (!second || extra) throw new Error(`${ref.join(':')} is not a pair of words`)
  return [first, second]
}

function wordSay([first, second, ...rest]: [string, ...string[]]): string {
  if (!second) return sayWord(first)
  return [sayJoined(first, second), ...rest.map((w) => sayWord(w))].join(' ')
}

function refSound(ref: WordRef): Sound {
  const [surah, ayah, word, to] = ref
  const single = to === undefined || to === word ? wordAudioUrl(surah, ayah, word) : null
  return single ? { url: single, of: 'word' } : { url: audioUrl(surah, ayah), of: 'ayah' }
}

function wordTile(ref: WordRef, tip?: string): Tile {
  const parts = refWords(ref)
  return { id: ref.join('-'), ar: forDisplay(parts.join(' ')), say: wordSay(parts), tip, sound: refSound(ref) }
}

function letterTile(key: LetterKey): Tile {
  const l = letter(key)
  const heard = HEAR_LETTER[key]
  return {
    id: key,
    ar: l.char,
    say: l.name,
    detail: `in ${sayWord(refWords(heard)[0])}`,
    sound: refSound(heard),
  }
}

function drillTile(drill: Drill, i: number): Tile {
  const { ar, say } = composeDrill(drill)
  return { id: `${i}-${say}`, ar, say }
}

export function resolveAyahs({ surah, from, to }: AyahRef): AyahView[] {
  const s = getSurah(surah)
  if (!s) throw new Error(`No surah ${surah} in the dataset`)
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const ayah = getAyah(surah, from + i)
    const parts = tokens(ayah.arabic)
    const words: Tile[] = []
    parts.forEach((part, at) => {
      if (!isWordToken(part)) {
        // A stop sign belongs to the word before it.
        const last = words.at(-1)
        if (last) last.ar += `\u00A0${part}`
        return
      }
      const url = wordAudioUrl(surah, ayah.number, at + 1)
      words.push({
        id: `${surah}-${ayah.number}-${at + 1}`,
        ar: forDisplay(part),
        say: sayWord(part),
        sound: url ? { url, of: 'word' } : undefined,
      })
    })
    return {
      id: `${surah}-${ayah.number}`,
      surahName: s.englishName,
      surah,
      ayah: ayah.number,
      words,
      transliteration: ayah.transliteration,
      translation: ayah.translation,
      url: audioUrl(surah, ayah.number),
    }
  })
}

function resolveBlock(block: Block): BlockView {
  const { title, note } = block
  switch (block.kind) {
    case 'letters':
      return { title, note, kind: 'tiles', size: 'letter', tiles: block.letters.map(letterTile) }
    case 'groups':
      return {
        title,
        note,
        kind: 'groups',
        groups: block.groups.map((g) => ({ label: g.label, tiles: g.letters.map(letterTile) })),
      }
    case 'forms':
      return {
        title,
        note,
        kind: 'forms',
        rows: block.letters.map((key) => {
          const l = letter(key)
          const f = letterForms(l.char)
          return { name: l.name, shapes: [f.isolated, f.initial, f.medial, f.final] }
        }),
      }
    case 'drill':
      return { title, note, kind: 'tiles', size: 'syllable', tiles: block.items.map(drillTile) }
    case 'words':
      return { title, note, kind: 'tiles', size: 'word', tiles: block.words.map((w) => wordTile(w.ref, w.tip)) }
    case 'stops':
      return {
        title,
        note,
        kind: 'stops',
        rows: block.words.map(({ ref }) => {
          const [word] = refWords(ref)
          return {
            id: ref.join('-'),
            ar: forDisplay(word),
            joined: sayWord(word),
            stopped: sayWord(word, { stop: true }),
          }
        }),
      }
    case 'signs':
      return { title, note, kind: 'signs', signs: block.signs }
    case 'ayahs':
      return { title, note, kind: 'ayahs', ayahs: resolveAyahs(block.ayahs) }
  }
}

/** Put the answer among the other options in a fixed but varied place. */
function place(answer: string, others: readonly string[], seed: number): string[] {
  const options = [...others]
  options.splice(seed % (others.length + 1), 0, answer)
  return options
}

const ALL_NOON = Object.values(NOON_RULE_NAMES)
const ALL_MEEM = Object.values(MEEM_RULE_NAMES)

function ruleQuestion(ask: string, ref: WordRef, answer: string | null, all: string[]): QuestionView {
  if (!answer) throw new Error(`No rule applies at ${ref.join(':')}`)
  return { kind: 'choice', ask, ar: forDisplay(refWords(ref).join(' ')), options: all, answer }
}

function resolveQuestion(question: Question, seed: number): QuestionView {
  switch (question.q) {
    case 'name': {
      const l = letter(question.letter)
      const others = question.others.map((k) => letter(k).name)
      return { kind: 'choice', ask: 'What is this letter called?', ar: l.char, options: place(l.name, others, seed), answer: l.name }
    }
    case 'find': {
      const l = letter(question.letter)
      const others = question.others.map((k) => letter(k).char)
      return { kind: 'choice', ask: `Which one is ${l.name}?`, arabicOptions: true, options: place(l.char, others, seed), answer: l.char }
    }
    case 'read': {
      const d = composeDrill(question.item)
      const others = question.others.map((o) => composeDrill(o).say)
      return { kind: 'choice', ask: 'How do you read this?', ar: d.ar, options: place(d.say, others, seed), answer: d.say }
    }
    case 'read-word': {
      const parts = refWords(question.ref)
      const answer = wordSay(parts)
      const others = question.others.map((r) => wordSay(refWords(r)))
      return { kind: 'choice', ask: 'How do you read this word?', ar: forDisplay(parts.join(' ')), options: place(answer, others, seed), answer }
    }
    case 'say': {
      const parts = refWords(question.ref)
      return { kind: 'reveal', ask: question.ask ?? 'Read this aloud, then check.', ar: forDisplay(parts.join(' ')), answer: wordSay(parts) }
    }
    case 'say-stopped': {
      const [word] = refWords(question.ref)
      return { kind: 'reveal', ask: 'Say this word and stop on it, then check.', ar: forDisplay(word), answer: sayWord(word, { stop: true }) }
    }
    case 'noon': {
      const [a, b] = refPair(question.ref)
      const rule = noonRule(a, b)
      return ruleQuestion('What happens to the “n” sound between these words?', question.ref, rule && NOON_RULE_NAMES[rule], ALL_NOON)
    }
    case 'meem': {
      const [a, b] = refPair(question.ref)
      const rule = meemRule(a, b)
      return ruleQuestion('What happens to the meem at the end of the first word?', question.ref, rule && MEEM_RULE_NAMES[rule], ALL_MEEM)
    }
    case 'article': {
      const kind = articleKind(refWords(question.ref)[0])
      const names = { moon: 'It is heard', sun: 'It melts into the next letter' }
      return ruleQuestion('What happens to the laam of “al-” here?', question.ref, kind && names[kind], Object.values(names))
    }
    case 'allah': {
      const parts = refWords(question.ref)
      const names = { heavy: 'Heavy', light: 'Light' }
      return ruleQuestion('Is the laam in Allah heavy or light here?', question.ref, names[allahWeight(parts.length > 1 ? parts[0] : null)], Object.values(names))
    }
    case 'raa': {
      const weight = raaWeight(refWords(question.ref)[0])
      const names = { heavy: 'Heavy', light: 'Light' }
      return ruleQuestion('Is the raa heavy or light here?', question.ref, weight && names[weight], Object.values(names))
    }
    case 'choice':
      return {
        kind: 'choice',
        ask: question.ask,
        options: place(question.answer, question.others, seed),
        answer: question.answer,
        because: question.because,
      }
  }
}

export function resolveLesson(lesson: Lesson): LessonView {
  const seed = lesson.id.length
  return {
    blocks: lesson.blocks.map(resolveBlock),
    listen: lesson.listen ? { note: lesson.listen.note, ayahs: resolveAyahs(lesson.listen) } : null,
    check: lesson.check.map((q, i) => resolveQuestion(q, seed + i)),
  }
}
