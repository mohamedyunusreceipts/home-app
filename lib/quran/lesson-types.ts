// Shapes shared by the lesson data, the server resolver and the lesson screen.
// Client-safe: types only.

import type { Drill, LetterKey } from './drills'

// ── Authoring ───────────────────────────────────────────────────────────────

/** [surah, ayah, word] or [surah, ayah, first word, last word]; words count from 1. */
export type WordRef = readonly [surah: number, ayah: number, word: number, to?: number]

export interface WordItem {
  ref: WordRef
  tip?: string
}

export interface AyahRef {
  surah: number
  from: number
  to: number
}

export interface Sign {
  /** Mark(s) on a neutral carrier; not Qur'anic text. */
  mark: string
  name: string
  meaning: string
}

interface BlockBase {
  title: string
  note?: string
}

export type Block = BlockBase &
  (
    | { kind: 'letters'; letters: readonly LetterKey[] }
    | { kind: 'groups'; groups: readonly { label: string; letters: readonly LetterKey[] }[] }
    | { kind: 'forms'; letters: readonly LetterKey[] }
    | { kind: 'drill'; items: readonly Drill[] }
    | { kind: 'words'; words: readonly WordItem[] }
    /** Each word joined to what follows, then as it sounds when you stop on it. */
    | { kind: 'stops'; words: readonly WordItem[] }
    | { kind: 'signs'; signs: readonly Sign[] }
    | { kind: 'ayahs'; ayahs: AyahRef }
  )

export type Question =
  | { q: 'name' | 'find'; letter: LetterKey; others: readonly LetterKey[] }
  | { q: 'read'; item: Drill; others: readonly Drill[] }
  | { q: 'read-word'; ref: WordRef; others: readonly WordRef[] }
  | { q: 'say'; ref: WordRef; ask?: string }
  | { q: 'say-stopped'; ref: WordRef }
  /** Answers worked out from the text by ./rules. */
  | { q: 'noon' | 'meem' | 'article' | 'allah' | 'raa'; ref: WordRef }
  | { q: 'choice'; ask: string; answer: string; others: readonly string[]; because?: string }

export interface Lesson {
  id: string
  stage: number
  title: string
  goal: string
  minutes: number
  explain: readonly string[]
  blocks: readonly Block[]
  listen?: AyahRef & { note: string }
  check: readonly Question[]
  canDo: string
  /** An existing chart or practice page that goes with the lesson. */
  more?: { href: string; label: string }
}

// ── Resolved for the screen ─────────────────────────────────────────────────

export interface Sound {
  url: string
  /** 'ayah' when the recording is the whole ayah the word sits in. */
  of: 'word' | 'ayah'
}

export interface Tile {
  id: string
  ar: string
  /** What tapping reveals: a letter's name or how the word is said. */
  say: string
  /** A second line under `say`. */
  detail?: string
  /** Always visible. */
  tip?: string
  sound?: Sound
}

export interface AyahView {
  id: string
  surahName: string
  surah: number
  ayah: number
  words: Tile[]
  transliteration: string
  translation: string
  url: string
}

export type BlockView = BlockBase &
  (
    | { kind: 'tiles'; size: 'letter' | 'syllable' | 'word'; tiles: Tile[] }
    | { kind: 'groups'; groups: { label: string; tiles: Tile[] }[] }
    | { kind: 'forms'; rows: { name: string; shapes: string[] }[] }
    | { kind: 'stops'; rows: { id: string; ar: string; joined: string; stopped: string }[] }
    | { kind: 'signs'; signs: readonly Sign[] }
    | { kind: 'ayahs'; ayahs: AyahView[] }
  )

export type QuestionView =
  | { kind: 'reveal'; ask: string; ar: string; answer: string }
  | {
      kind: 'choice'
      ask: string
      ar?: string
      /** Options are Arabic letters rather than words. */
      arabicOptions?: boolean
      options: string[]
      answer: string
      because?: string
    }

export interface LessonView {
  blocks: BlockView[]
  listen: { note: string; ayahs: AyahView[] } | null
  check: QuestionView[]
}
