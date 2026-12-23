// Stages 5–6 of the course: the everyday reading rules, then guided reading of
// Al-Fatihah and the short surahs from An-Nas backwards. No Qur'anic text here —
// only references that ./resolve-lesson looks up on the server. Tests check that
// every example really follows the rule it is listed under.

import type { Drill } from './drills'
import type { Lesson } from './lesson-types'
import { words } from './lessons-basics'

export const READING_LESSONS: readonly Lesson[] = [
  // ── Stage 5 · Reading rules ───────────────────────────────────────────────
  {
    id: 'standing-vowels',
    stage: 5,
    title: 'Standing and small vowels',
    goal: 'Read long vowels that are written small.',
    minutes: 8,
    explain: [
      'Sometimes the stretching letter is written tiny. A small upright alif above a letter (standing fat-ha, or khari zabar) is a full “aa” of two counts.',
      'A small waw after a letter is a long “oo”, and a small yaa is a long “ee”. You will often see them after the haa that means “his” or “him”.',
      'When you stop on that haa, the small letter falls away and you just say “h”.',
    ],
    blocks: [
      { kind: 'drill', title: 'Standing alif', items: (['ba', 'meem', 'laam', 'seen', 'ra', 'ha'] as const).map((l): Drill => ({ d: 'standing', l })) },
      { kind: 'words', title: 'Standing alif in words', words: words([1, 4, 1], [1, 7, 1], [106, 3, 3], [79, 26, 3], [114, 3, 1], [83, 9, 1], [111, 2, 2], [107, 3, 3]) },
      { kind: 'words', title: 'Small waw and small yaa', words: words([111, 2, 4], [84, 15, 3], [80, 6, 2], [78, 15, 2], [79, 40, 5], [106, 2, 1]) },
      {
        kind: 'signs',
        title: 'In a 13-line Indo-Pak print',
        note: 'The same sounds, drawn differently. Shown here on the letter haa.',
        signs: [
          { mark: '\u0647\u0670', name: 'Standing zabar', meaning: 'long “aa”, the same as here' },
          { mark: '\u0647\u0656', name: 'Standing zer (khari zer)', meaning: 'long “ee”, where this print uses a small yaa' },
          { mark: '\u0647\u0657', name: 'Upside-down pesh (ulta pesh)', meaning: 'long “oo”, where this print uses a small waw' },
        ],
      },
    ],
    check: [
      { q: 'read-word', ref: [1, 4, 1], others: [[114, 2, 1], [114, 3, 1]] },
      { q: 'say', ref: [106, 3, 3] },
      { q: 'say', ref: [78, 15, 2] },
      { q: 'choice', ask: 'How long is a standing alif?', answer: 'Two counts', others: ['One count', 'No sound at all'] },
    ],
    canDo: 'You can read “maaliki” with its small alif.',
  },
  {
    id: 'long-madd',
    stage: 5,
    title: 'The longer madd',
    goal: 'Know when to stretch for more than two counts.',
    minutes: 9,
    explain: [
      'A wavy line above a long vowel is the madd sign. It tells you to hold that vowel for longer than two counts.',
      'You’ll see it when a long vowel is followed by a hamza. Four or five counts is a common length. Use the length your teacher uses, and keep it the same throughout.',
      'When a long vowel is followed by a letter with a shaddah in the same word, hold it for six counts, as in the last word of Al-Fatihah.',
    ],
    blocks: [
      { kind: 'words', title: 'Hamza in the same word', words: words([110, 1, 2], [80, 12, 2], [82, 1, 2], [106, 2, 3], [107, 6, 3]) },
      { kind: 'words', title: 'Hamza at the start of the next word', note: 'These play the whole ayah, so you can hear the join.', words: words([108, 1, 1, 2], [109, 2, 1, 2], [109, 3, 4, 5], [106, 4, 1, 2], [111, 2, 1, 2]) },
      { kind: 'words', title: 'Before a shaddah: six counts', words: words([1, 7, 9], [79, 34, 3], [80, 33, 3]) },
    ],
    listen: { surah: 1, from: 7, to: 7, note: 'Listen to how long the last word is held.' },
    check: [
      { q: 'choice', ask: 'What does the wavy line above a letter mean?', answer: 'Hold it longer than two counts', others: ['Stop here', 'Say it quietly'] },
      { q: 'choice', ask: 'How long is the madd in the last word of Al-Fatihah?', answer: 'Six counts', others: ['Two counts', 'One count'], because: 'The long vowel comes right before a shaddah.' },
      { q: 'say', ref: [110, 1, 2] },
    ],
    canDo: 'You can spot a madd sign and hold it.',
  },
  {
    id: 'noon-clear-merge',
    stage: 5,
    title: 'Noon sakin 1: clear or merged',
    goal: 'Know when to say the “n” clearly and when it melts away.',
    minutes: 10,
    explain: [
      'A noon with no vowel (noon sakin) and a tanween both end in an “n” sound. What you do with that “n” depends on the next letter.',
      'Clear (izhaar): before the six throat letters, say a plain “n” with no extra hum.',
      'Merged (idghaam): when the next word starts with yaa, noon, meem or waw, the “n” melts into it with a two-count hum. Before laam and raa it melts completely, with no hum.',
      'The script helps you. A noon with its sukoon showing is clear. A bare noon is not.',
    ],
    blocks: [
      { kind: 'letters', title: 'The six throat letters', letters: ['hamza', 'ha', 'ayn', 'hha', 'ghayn', 'kha'] },
      { kind: 'words', title: 'Clear', note: 'Where two words are shown, the whole ayah plays.', words: words([1, 7, 3], [111, 2, 3], [79, 40, 2, 3], [88, 5, 2, 3], [112, 4, 4, 5], [88, 4, 2, 3]) },
      { kind: 'words', title: 'Merged with a hum', words: words([99, 7, 1, 2], [79, 36, 3, 4], [111, 1, 4, 5], [105, 4, 2, 3], [111, 5, 3, 4], [80, 19, 1, 2]) },
      { kind: 'words', title: 'Merged with no hum', words: words([112, 4, 2, 3], [104, 1, 1, 2], [78, 36, 2, 3], [96, 7, 1, 2], [107, 4, 1, 2]) },
    ],
    check: [
      { q: 'noon', ref: [88, 5, 2, 3] },
      { q: 'noon', ref: [112, 4, 2, 3] },
      { q: 'noon', ref: [111, 1, 4, 5] },
      { q: 'noon', ref: [112, 4, 4, 5] },
    ],
    canDo: 'You know why we say “yakul-lahoo” in Al-Ikhlas.',
    more: { href: '/quran/learn/tajweed', label: 'Open the tajweed reference' },
  },
  {
    id: 'noon-change-hide',
    stage: 5,
    title: 'Noon sakin 2: changed or hidden',
    goal: 'Handle an “n” before baa, and before the letters that are left.',
    minutes: 9,
    explain: [
      'Changed (iqlaab): before a baa, the “n” turns into an “m” with a two-count hum. The script marks it with a tiny meem.',
      'Hidden (ikhfaa): before the other fifteen letters, the “n” is softened. Your tongue doesn’t press for the “n”. It gets ready for the next letter while you hum for two counts.',
      'You can often tell just by looking. A tiny meem means change. A bare noon or a staggered tanween means merge or hide.',
    ],
    blocks: [
      { kind: 'words', title: 'Changed to m', words: words([98, 4, 7, 8], [92, 8, 2, 3], [86, 7, 2, 3], [80, 16, 1, 2]) },
      { kind: 'letters', title: 'The fifteen hiding letters', letters: ['ta', 'tha', 'jeem', 'daal', 'dhaal', 'zay', 'seen', 'sheen', 'saad', 'daad', 'tta', 'zza', 'fa', 'qaaf', 'kaaf'] },
      { kind: 'words', title: 'Hidden', words: words([109, 3, 2], [113, 2, 1, 2], [105, 4, 3, 4], [107, 5, 3, 4], [88, 7, 5, 6], [79, 37, 2, 3], [111, 3, 2, 3]) },
    ],
    listen: { surah: 113, from: 2, to: 2, note: 'Hear the soft hum between the first two words.' },
    check: [
      { q: 'noon', ref: [92, 8, 2, 3] },
      { q: 'noon', ref: [113, 2, 1, 2] },
      { q: 'noon', ref: [111, 3, 2, 3] },
      { q: 'choice', ask: 'What does a tiny meem over a noon tell you?', answer: 'Say it as “m”, with a hum', others: ['Stop here', 'Say a clear “n”'] },
    ],
    canDo: 'You know all four things that can happen to a noon sakin.',
  },
  {
    id: 'meem-sakin',
    stage: 5,
    title: 'Meem sakin',
    goal: 'Know when a meem with no vowel hums and when it is clear.',
    minutes: 6,
    explain: [
      'Meem sakin is simpler, with only three cases.',
      'Before another meem, the two merge with a two-count hum. Before a baa, the meem is held softly with a hum. Before every other letter it is clear.',
      'Take care to keep it clear before waw and faa, because your lips are already close.',
    ],
    blocks: [
      { kind: 'words', title: 'Merged into meem', note: 'These play the whole ayah.', words: words([106, 4, 2, 3], [104, 8, 2, 3], [97, 4, 6, 7]) },
      { kind: 'words', title: 'Held softly before baa', words: words([105, 4, 1, 2], [100, 11, 2, 3]) },
      { kind: 'words', title: 'Clear', words: words([105, 1, 1, 2], [109, 6, 1, 2], [1, 7, 4, 5], [1, 7, 7, 8], [78, 3, 2, 3]) },
    ],
    listen: { surah: 105, from: 4, to: 4, note: 'Four words with three hums: a soft meem, a merged tanween and a hidden noon.' },
    check: [
      { q: 'meem', ref: [105, 4, 1, 2] },
      { q: 'meem', ref: [106, 4, 2, 3] },
      { q: 'meem', ref: [1, 7, 7, 8] },
    ],
    canDo: 'You can read a meem sakin correctly before any letter.',
  },
  {
    id: 'sun-moon',
    stage: 5,
    title: 'Al-: sun and moon letters',
    goal: 'Know when the laam of “al-” is heard.',
    minutes: 9,
    explain: [
      'Many words begin with al- (“the”). Before half of the letters, called moon letters, you hear the laam: al-ḥamdu.',
      'Before the other half, the sun letters, the laam melts and the next letter is doubled: ar-raḥmaan, not al-raḥmaan. The script shows a sukoon on the laam when you say it, and nothing on it when you don’t.',
      'The alif at the front is a joining alif. Say it if you start on that word. If you are carrying on from the word before, skip straight over it.',
    ],
    blocks: [
      { kind: 'letters', title: 'Sun letters: the laam melts', letters: ['ta', 'tha', 'daal', 'dhaal', 'ra', 'zay', 'seen', 'sheen', 'saad', 'daad', 'tta', 'zza', 'laam', 'noon'] },
      { kind: 'letters', title: 'Moon letters: the laam is heard', letters: ['hamza', 'ba', 'jeem', 'hha', 'kha', 'ayn', 'ghayn', 'fa', 'qaaf', 'kaaf', 'meem', 'ha', 'waw', 'ya'] },
      { kind: 'words', title: 'The laam is heard', words: words([1, 2, 1], [113, 1, 4], [106, 3, 4], [108, 1, 3], [107, 2, 4], [1, 7, 6]) },
      { kind: 'words', title: 'The laam melts', words: words([114, 1, 4], [1, 1, 3], [1, 4, 3], [112, 2, 2], [81, 1, 2], [1, 6, 2]) },
      { kind: 'words', title: 'Joined to the word before', note: 'The alif goes silent. These pairs play the whole ayah.', words: words([1, 2, 3, 4], [1, 4, 2, 3], [113, 1, 3, 4], [114, 1, 3, 4]) },
    ],
    check: [
      { q: 'article', ref: [114, 1, 4] },
      { q: 'article', ref: [113, 1, 4] },
      { q: 'article', ref: [81, 1, 2] },
      { q: 'say', ref: [1, 4, 2, 3], ask: 'Read these two words joined, then check.' },
    ],
    canDo: 'You can join “rabbil-ʿaalameen” smoothly.',
  },
  {
    id: 'allah-and-raa',
    stage: 5,
    title: 'Heavy or light: Allah and raa',
    goal: 'Choose the right weight for the laam in Allah and for raa.',
    minutes: 8,
    explain: [
      'The laam in Allah’s name is heavy after a fat-ha or a dhamma, and when you start with it. After a kasra it is light, as in bismillaah.',
      'Raa is heavy with a fat-ha or a dhamma, and light with a kasra. If the raa has a sukoon, look at the vowel before it: fat-ha or dhamma makes it heavy, kasra makes it light.',
      'There are a few exceptions for raa. A teacher will show you those when you meet them.',
    ],
    blocks: [
      { kind: 'words', title: 'Allah: heavy', words: [{ ref: [112, 2, 1], tip: 'starting with it' }, { ref: [112, 1, 2, 3], tip: 'after a fat-ha' }, { ref: [110, 1, 3, 4], tip: 'after a dhamma' }] },
      { kind: 'words', title: 'Allah: light', words: [{ ref: [1, 1, 1, 2], tip: 'after a kasra' }, { ref: [1, 2, 2], tip: 'after a kasra' }, { ref: [110, 2, 5, 6], tip: 'after a kasra' }] },
      { kind: 'words', title: 'Raa: heavy', words: [{ ref: [1, 2, 3], tip: 'fat-ha' }, { ref: [1, 1, 3], tip: 'fat-ha' }, { ref: [106, 1, 2], tip: 'fat-ha' }, { ref: [108, 3, 4], tip: 'dhamma' }, { ref: [105, 4, 1], tip: 'sukoon after fat-ha' }, { ref: [85, 21, 3], tip: 'sukoon after dhamma' }] },
      { kind: 'words', title: 'Raa: light', words: [{ ref: [113, 2, 2], tip: 'kasra' }, { ref: [1, 7, 5], tip: 'kasra' }, { ref: [106, 2, 2], tip: 'kasra' }, { ref: [85, 18, 1], tip: 'sukoon after kasra' }] },
    ],
    check: [
      { q: 'allah', ref: [1, 1, 1, 2] },
      { q: 'allah', ref: [110, 1, 3, 4] },
      { q: 'raa', ref: [113, 2, 2] },
      { q: 'raa', ref: [106, 1, 2] },
    ],
    canDo: 'You can say “Allah” with the right weight in each place.',
  },
  {
    id: 'stopping',
    stage: 5,
    title: 'Stopping and the stop signs',
    goal: 'Stop correctly at the end of an ayah and at the signs.',
    minutes: 9,
    explain: [
      'When you stop on a word (waqf), its last short vowel goes quiet: al-ʿaalameena becomes al-ʿaalameen. The tanween endings “un” and “in” go quiet too.',
      'Two to remember: an “an” ending becomes a long “aa”, and the round taa becomes an “h”.',
      'If you run out of breath in the middle, that’s fine. Stop, go back a word or two, and carry on.',
    ],
    blocks: [
      { kind: 'stops', title: 'Joined, then stopping', words: words([1, 2, 4], [112, 1, 4], [111, 3, 4], [110, 2, 7], [78, 10, 3], [88, 2, 3], [80, 41, 2]) },
      {
        kind: 'signs',
        title: 'The signs in this script',
        note: 'They sit small and high, after a word.',
        signs: [
          { mark: '\u0640\u06D8', name: 'Small meem', meaning: 'you must stop here' },
          { mark: '\u0640\u06D9', name: 'Small laam-alif', meaning: 'don’t stop here' },
          { mark: '\u0640\u06DA', name: 'Small jeem', meaning: 'stop or carry on; both are fine' },
          { mark: '\u0640\u06D7', name: 'Small qalaa', meaning: 'you may carry on, but stopping is better' },
          { mark: '\u0640\u06D6', name: 'Small ṣalaa', meaning: 'you may stop, but carrying on is better' },
          { mark: '\u0640\u06DB', name: 'Three dots, seen twice', meaning: 'stop at one of the two places, not at both' },
        ],
      },
    ],
    listen: { surah: 110, from: 3, to: 3, note: 'Find the small jeem in the middle. The reciter may stop there or carry on.' },
    check: [
      { q: 'say-stopped', ref: [1, 2, 4] },
      { q: 'say-stopped', ref: [110, 2, 7] },
      { q: 'say-stopped', ref: [88, 2, 3] },
      { q: 'choice', ask: 'What does a small jeem mean?', answer: 'Stop or carry on; both are fine', others: ['You must stop', 'Don’t stop here'] },
    ],
    canDo: 'You can finish an ayah properly. You’re ready to read.',
  },

  // ── Stage 6 · Reading Qur'an ──────────────────────────────────────────────
  {
    id: 'read-fatihah-1',
    stage: 6,
    title: 'Al-Fatihah, first half',
    goal: 'Read ayahs 1 to 4 slowly and correctly.',
    minutes: 12,
    explain: [
      'You may already know this by heart. Now read it. Put your finger under each word and follow the page, not your memory.',
      'Listen to an ayah once, read it yourself, then listen again. Tap any word you’re unsure of.',
    ],
    blocks: [
      {
        kind: 'words',
        title: 'Look out for these',
        words: [
          { ref: [1, 1, 1, 2], tip: 'light laam in Allah, after a kasra' },
          { ref: [1, 1, 3], tip: 'laam melts into raa; the small alif is long' },
          { ref: [1, 2, 1], tip: 'laam is heard; breathy ḥaa' },
          { ref: [1, 2, 3], tip: 'lean on the baa' },
          { ref: [1, 4, 1], tip: 'small alif, so a long “aa”' },
        ],
      },
      { kind: 'ayahs', title: 'Read', ayahs: { surah: 1, from: 1, to: 4 } },
    ],
    check: [
      { q: 'say-stopped', ref: [1, 2, 4] },
      { q: 'article', ref: [1, 3, 1] },
      { q: 'say', ref: [1, 4, 2, 3], ask: 'Read these two words joined, then check.' },
    ],
    canDo: 'You can read the first half of Al-Fatihah from the page.',
  },
  {
    id: 'read-fatihah-2',
    stage: 6,
    title: 'Al-Fatihah, second half',
    goal: 'Read ayahs 5 to 7 and finish the surah.',
    minutes: 12,
    explain: [
      'This half has more heavy letters and throat letters, so take it slower. There is no rush.',
      'The last word has the longest madd in the surah: a heavy ḍaad, then six counts. Listen to it a few times.',
    ],
    blocks: [
      {
        kind: 'words',
        title: 'Look out for these',
        words: [
          { ref: [1, 5, 1], tip: 'shaddah on the yaa; don’t skip it' },
          { ref: [1, 5, 4], tip: 'light seen and taa, then ʿayn' },
          { ref: [1, 6, 1], tip: 'starts with “i” if you begin here' },
          { ref: [1, 7, 1], tip: 'heavy ṣaad and ṭaa' },
          { ref: [1, 7, 3], tip: 'clear noon before ʿayn; light taa' },
          { ref: [1, 7, 6], tip: 'ghayn, then ḍaad' },
          { ref: [1, 7, 9], tip: 'hold for six counts' },
        ],
      },
      { kind: 'ayahs', title: 'Read', ayahs: { surah: 1, from: 5, to: 7 } },
    ],
    check: [
      { q: 'say', ref: [1, 5, 1] },
      { q: 'meem', ref: [1, 7, 4, 5] },
      { q: 'say-stopped', ref: [1, 5, 4] },
      { q: 'choice', ask: 'Why is the noon clear in the third word of ayah 7?', answer: 'A throat letter comes after it', others: ['It has a shaddah', 'It is at the end of an ayah'] },
    ],
    canDo: 'You can read the whole of Al-Fatihah. Read it to someone who can listen and correct you.',
  },
  {
    id: 'read-nas',
    stage: 6,
    title: 'Surah An-Nas (114)',
    goal: 'Read your first short surah.',
    minutes: 10,
    explain: [
      'From here, do as madressah children do: start at the last surah and work backwards.',
      'Every ayah except the fourth ends with the same word. Notice the hum on its noon each time.',
    ],
    blocks: [
      {
        kind: 'words',
        title: 'Look out for these',
        words: [
          { ref: [114, 1, 3, 4], tip: 'skip over the joining alif' },
          { ref: [114, 1, 4], tip: 'two-count hum on the noon' },
          { ref: [114, 2, 1], tip: 'short “a” here, unlike Al-Fatihah' },
          { ref: [114, 4, 1, 2], tip: 'hidden noon before sheen' },
          { ref: [114, 5, 2], tip: 'the seen is closed the first time' },
        ],
      },
      { kind: 'ayahs', title: 'Read', ayahs: { surah: 114, from: 1, to: 6 } },
    ],
    check: [
      { q: 'noon', ref: [114, 4, 1, 2] },
      { q: 'read-word', ref: [114, 2, 1], others: [[1, 4, 1], [114, 3, 1]] },
      { q: 'say-stopped', ref: [114, 1, 4] },
    ],
    canDo: 'You can read Surah An-Nas.',
  },
  {
    id: 'read-falaq',
    stage: 6,
    title: 'Surah Al-Falaq (113)',
    goal: 'Read it with a clean bounce at the end of each ayah.',
    minutes: 10,
    explain: [
      'Every ayah ends on a qalqalah letter: qaaf, qaaf, baa, daal, daal. When you stop, let it bounce.',
      'The word for “evil” comes four times. Its raa is light and doubled.',
    ],
    blocks: [
      {
        kind: 'words',
        title: 'Look out for these',
        words: [
          { ref: [113, 2, 1, 2], tip: 'hidden noon before sheen' },
          { ref: [113, 3, 3, 4], tip: 'clear tanween before hamza' },
          { ref: [113, 4, 3], tip: 'doubled noon and faa; two small alifs' },
          { ref: [113, 5, 3, 4], tip: 'clear tanween before hamza' },
        ],
      },
      {
        kind: 'stops',
        title: 'Stop and bounce',
        words: words([113, 1, 4], [113, 2, 4], [113, 3, 5], [113, 4, 5], [113, 5, 5]),
      },
      { kind: 'ayahs', title: 'Read', ayahs: { surah: 113, from: 1, to: 5 } },
    ],
    check: [
      { q: 'noon', ref: [113, 3, 3, 4] },
      { q: 'raa', ref: [113, 2, 2] },
      { q: 'say-stopped', ref: [113, 4, 5] },
    ],
    canDo: 'You can read Surah Al-Falaq.',
  },
  {
    id: 'read-ikhlas',
    stage: 6,
    title: 'Surah Al-Ikhlas (112)',
    goal: 'Read it with care for the daal at each ending.',
    minutes: 8,
    explain: [
      'It is short, but it uses a lot of what you’ve learnt: the heavy laam in Allah, qalqalah, a merged noon and a clear tanween.',
      'You’ll see a tiny meem on the very last word. It only matters if you join on to the next surah’s bismillah. When you stop, just say “aḥad”.',
    ],
    blocks: [
      {
        kind: 'words',
        title: 'Look out for these',
        words: [
          { ref: [112, 1, 2, 3], tip: 'heavy laam, after a fat-ha' },
          { ref: [112, 3, 2], tip: 'bounce on the daal' },
          { ref: [112, 4, 2, 3], tip: 'noon melts into laam, with no hum' },
          { ref: [112, 4, 4, 5], tip: 'clear tanween before hamza' },
        ],
      },
      { kind: 'ayahs', title: 'Read', ayahs: { surah: 112, from: 1, to: 4 } },
    ],
    check: [
      { q: 'allah', ref: [112, 1, 2, 3] },
      { q: 'noon', ref: [112, 4, 2, 3] },
      { q: 'say-stopped', ref: [112, 1, 4] },
    ],
    canDo: 'You can read the last three surahs of the Qur’an.',
  },
  {
    id: 'read-masad-nasr',
    stage: 6,
    title: 'Al-Masad and An-Nasr (111, 110)',
    goal: 'Read two more surahs, then carry on by yourself.',
    minutes: 15,
    explain: [
      'Two surahs this time. Do one today and one tomorrow if you like.',
      'After this, keep going backwards in the same way: Al-Kafiroon (109), Al-Kawthar (108), Al-Ma’un (107), Quraysh (106) and Al-Fil (105). They are all under Read, with audio.',
    ],
    blocks: [
      {
        kind: 'words',
        title: 'Look out for these',
        words: [
          { ref: [111, 1, 4, 5], tip: 'tanween merges into waw, with a hum' },
          { ref: [111, 3, 2, 3], tip: 'hidden tanween before dhaal' },
          { ref: [111, 5, 3, 4], tip: 'tanween merges into meem, with a hum' },
          { ref: [110, 1, 2], tip: 'longer madd before hamza' },
          { ref: [110, 2, 7], tip: 'becomes “afwaajaa” when you stop' },
        ],
      },
      { kind: 'ayahs', title: 'Read Al-Masad', ayahs: { surah: 111, from: 1, to: 5 } },
      { kind: 'ayahs', title: 'Read An-Nasr', ayahs: { surah: 110, from: 1, to: 3 } },
    ],
    check: [
      { q: 'noon', ref: [111, 5, 3, 4] },
      { q: 'noon', ref: [111, 3, 2, 3] },
      { q: 'say-stopped', ref: [110, 2, 7] },
      { q: 'say-stopped', ref: [111, 1, 4] },
    ],
    canDo: 'You can read. Keep it alive with a few lines every day.',
    more: { href: '/quran/read/109', label: 'Carry on with Al-Kafiroon (109)' },
  },
]
