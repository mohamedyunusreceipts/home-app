// The lesson-by-lesson course: learning to read, in the order a South African
// madressah qa'idah usually follows. Client-safe.
//
// These files hold no Qur'anic text. Every Qur'anic word or ayah is a reference
// (surah, ayah, word) that ./resolve-lesson looks up in the verified dataset on
// the server, and unit tests prove each one exists and shows what the lesson
// says it shows. Practice syllables come from ./drills.
//
// Lesson ids are saved in quran_progress.completed_lessons — never rename one.

import type { Lesson } from './lesson-types'
import { BASIC_LESSONS } from './lessons-basics'
import { READING_LESSONS } from './lessons-reading'

export const STAGES: readonly { stage: number; title: string; blurb: string }[] = [
  { stage: 1, title: 'The letters', blurb: 'Names, shapes and where each sound comes from' },
  { stage: 2, title: 'Short vowels', blurb: 'Fat-ha, kasra, dhamma and tanween' },
  { stage: 3, title: 'Long and soft sounds', blurb: 'Madd letters and leen letters' },
  { stage: 4, title: 'Sukoon and shaddah', blurb: 'Closing and doubling a letter' },
  { stage: 5, title: 'Reading rules', blurb: 'The everyday tajweed that ties words together' },
  { stage: 6, title: 'Reading Qur’an', blurb: 'Al-Fatihah, then the short surahs from An-Nas backwards' },
]

export const LESSONS: readonly Lesson[] = [...BASIC_LESSONS, ...READING_LESSONS]

export const TEACHER_NOTE =
  'These lessons support a teacher (your mu’allim or mu’allimah, apa, or imam) and don’t replace one, because pronunciation needs someone to listen to you.'

/** How the "say it" spellings work. */
export const SPELLING_KEY: readonly { spelling: string; meaning: string }[] = [
  { spelling: 'aa, ee, oo', meaning: 'long vowels, held for two counts' },
  { spelling: 'ṣ ḍ ṭ ẓ', meaning: 'the heavy, full-mouth twins of s, d, t and dh' },
  { spelling: 'ḥ', meaning: 'a breathy h from the middle of the throat' },
  { spelling: 'ʿ', meaning: 'the letter ʿayn, from the middle of the throat' },
  { spelling: 'ʾ', meaning: 'hamza, the small catch in “uh-oh”' },
  { spelling: 'th, dh', meaning: '“th” as in think, “dh” as in this' },
  { spelling: 'kh, gh', meaning: 'the Afrikaans g in “goed”, and its voiced partner' },
]

/** What looks different between this app's print and the 13-line print. */
export const SCRIPT_NOTE: readonly string[] = [
  'This app shows the Uthmani script used in the Madinah print. Many South African homes use the 13-line Indo-Pak print instead. You recite the same words from both; some of the marks are drawn differently.',
  'Joining alif: here it carries a small ṣaad-shaped mark (ٱ). The Indo-Pak print leaves that alif bare, or gives it a vowel where you would start on it.',
  'Long vowels: where this print puts a small waw or small yaa after a letter, the Indo-Pak print uses an upside-down pesh or a standing zer.',
  'Final yaa: here it is written without its two dots.',
  'Stop signs: the Indo-Pak print has more kinds, and they are not always in the same places.',
]

const LESSON_IDS: ReadonlySet<string> = new Set(LESSONS.map((l) => l.id))

export interface NumberedLesson {
  lesson: Lesson
  number: number
}

export function getLesson(id: string): NumberedLesson | null {
  const lesson = LESSONS.find((l) => l.id === id)
  return lesson ? { lesson, number: LESSONS.indexOf(lesson) + 1 } : null
}

/**
 * The lesson to offer next, or null when all are done. Looks forward from the
 * lesson finished most recently, so someone who skips ahead isn't sent back to
 * lesson 1, then wraps round to anything still open. `completed` is in the
 * order lessons were finished.
 */
export function nextLesson(completed: readonly string[]): NumberedLesson | null {
  const done = new Set(completed)
  const last = completed.filter((id) => LESSON_IDS.has(id)).at(-1)
  const start = last ? LESSONS.findIndex((l) => l.id === last) + 1 : 0
  const lesson = [...LESSONS.slice(start), ...LESSONS.slice(0, start)].find((l) => !done.has(l.id))
  return lesson ? { lesson, number: LESSONS.indexOf(lesson) + 1 } : null
}

export function countDone(completed: Iterable<string>): number {
  return [...new Set(completed)].filter((id) => LESSON_IDS.has(id)).length
}
