// Stages 1–4 of the course: letters, short vowels, long sounds, sukoon and
// shaddah. See ./lessons for how this fits together. No Qur'anic text here —
// only references that ./resolve-lesson looks up on the server.

import { ALL_LETTERS, type Drill, type LetterKey, type Vowel } from './drills'
import type { Lesson, WordItem, WordRef } from './lesson-types'

const AIU: readonly Vowel[] = ['a', 'i', 'u']

const each = (
  d: 'short' | 'tanween' | 'long' | 'closed' | 'doubled',
  letters: readonly LetterKey[],
  vowels: readonly Vowel[] = AIU,
): Drill[] => letters.flatMap((l) => vowels.map((v): Drill => ({ d, l, v })))

export const words = (...refs: WordRef[]): WordItem[] => refs.map((ref) => ({ ref }))

export const BASIC_LESSONS: readonly Lesson[] = [
  // ── Stage 1 · The letters ─────────────────────────────────────────────────
  {
    id: 'letters-1',
    stage: 1,
    title: 'First letters: alif to khaa',
    goal: 'Know the first seven letters by sight and by name.',
    minutes: 8,
    explain: [
      'Arabic is read from right to left. There are 28 letters, and in madressah you learn their names first, before any vowels.',
      'Tap a letter to see its name and hear it at work in a word from the Qur’an. Say the name out loud three times before you move on.',
      'Alif is special: on its own it makes no sound. It carries a vowel or stretches one, as you’ll see later.',
    ],
    blocks: [
      { kind: 'letters', title: 'Say each name', letters: ['alif', 'ba', 'ta', 'tha', 'jeem', 'hha', 'kha'] },
    ],
    listen: { surah: 114, from: 1, to: 1, note: 'Just listen for now. You’ll be reading this surah yourself later in the course.' },
    check: [
      { q: 'name', letter: 'ba', others: ['ta', 'tha'] },
      { q: 'name', letter: 'jeem', others: ['hha', 'kha'] },
      { q: 'find', letter: 'tha', others: ['ba', 'ta'] },
      { q: 'find', letter: 'kha', others: ['jeem', 'hha'] },
    ],
    canDo: 'You can name the first seven letters.',
  },
  {
    id: 'letters-2',
    stage: 1,
    title: 'Middle letters: daal to ẓaa',
    goal: 'Add the next ten letters.',
    minutes: 10,
    explain: [
      'These ten come in pairs: the same shape, with and without dots. Learn them two at a time.',
      'Ṣaad, ḍaad, ṭaa and ẓaa are said with a full, heavy mouth. Don’t worry about getting that perfect yet; just notice that they feel bigger.',
    ],
    blocks: [
      { kind: 'letters', title: 'Say each name', letters: ['daal', 'dhaal', 'ra', 'zay', 'seen', 'sheen', 'saad', 'daad', 'tta', 'zza'] },
    ],
    check: [
      { q: 'name', letter: 'dhaal', others: ['daal', 'zay'] },
      { q: 'name', letter: 'saad', others: ['daad', 'seen'] },
      { q: 'find', letter: 'sheen', others: ['seen', 'saad'] },
      { q: 'find', letter: 'tta', others: ['zza', 'daad'] },
    ],
    canDo: 'You can name seventeen letters.',
  },
  {
    id: 'letters-3',
    stage: 1,
    title: 'Last letters: ʿayn to yaa',
    goal: 'Finish the alphabet, and meet hamza.',
    minutes: 10,
    explain: [
      'Eleven more letters and the alphabet is complete.',
      'Hamza is the small catch in the throat, like the break in “uh-oh”. It can stand alone or sit on an alif, waw or yaa.',
      'Once you know these, say the whole alphabet from alif to yaa every day. A few minutes daily goes further than one long session a week.',
    ],
    blocks: [
      { kind: 'letters', title: 'Say each name', letters: ['ayn', 'ghayn', 'fa', 'qaaf', 'kaaf', 'laam', 'meem', 'noon', 'ha', 'waw', 'ya', 'hamza'] },
    ],
    check: [
      { q: 'name', letter: 'ayn', others: ['ghayn', 'hamza'] },
      { q: 'name', letter: 'qaaf', others: ['fa', 'kaaf'] },
      { q: 'find', letter: 'noon', others: ['ya', 'laam'] },
      { q: 'find', letter: 'waw', others: ['ha', 'meem'] },
    ],
    canDo: 'You can name all 28 letters, and hamza.',
    more: { href: '/quran/learn/letters', label: 'Practise with letter flashcards' },
  },
  {
    id: 'look-alikes',
    stage: 1,
    title: 'Letters that look alike',
    goal: 'Tell similar letters apart by their dots.',
    minutes: 6,
    explain: [
      'Many letters share a shape, and the dots tell you which one it is. Look for the dots first: how many, and above or below?',
      'Baa has one dot below. Taa has two above, thaa has three above, noon has one above, and yaa has two below.',
      'In the script used here, a yaa at the end of a word is written without its dots.',
    ],
    blocks: [
      {
        kind: 'groups',
        title: 'Read across each family',
        groups: [
          { label: 'Bowl', letters: ['ba', 'ta', 'tha', 'noon', 'ya'] },
          { label: 'Hook', letters: ['jeem', 'hha', 'kha'] },
          { label: 'Corner', letters: ['daal', 'dhaal'] },
          { label: 'Tail', letters: ['ra', 'zay'] },
          { label: 'Teeth', letters: ['seen', 'sheen'] },
          { label: 'Loop', letters: ['saad', 'daad'] },
          { label: 'Loop with a stem', letters: ['tta', 'zza'] },
          { label: 'Open mouth', letters: ['ayn', 'ghayn'] },
          { label: 'Round head', letters: ['fa', 'qaaf'] },
        ],
      },
    ],
    check: [
      { q: 'find', letter: 'ta', others: ['tha', 'noon', 'ba'] },
      { q: 'find', letter: 'hha', others: ['kha', 'jeem'] },
      { q: 'name', letter: 'zay', others: ['ra', 'dhaal'] },
      { q: 'name', letter: 'ghayn', others: ['ayn', 'kha'] },
      { q: 'name', letter: 'fa', others: ['qaaf', 'waw'] },
    ],
    canDo: 'You can tell look-alike letters apart at a glance.',
  },
  {
    id: 'heavy-light',
    stage: 1,
    title: 'Heavy and light letters',
    goal: 'Know the seven letters that are always said with a full mouth.',
    minutes: 6,
    explain: [
      'Seven letters are always heavy, or “full mouth”: the back of the tongue lifts and the sound fills the mouth. The rest are normally light, with a flatter mouth.',
      'It matters, because some words differ only by a heavy or a light letter.',
      'Raa, and the laam in Allah’s name, can be either. They get their own lesson later.',
    ],
    blocks: [
      { kind: 'letters', title: 'The seven heavy letters', letters: ['kha', 'saad', 'daad', 'ghayn', 'tta', 'qaaf', 'zza'] },
      {
        kind: 'groups',
        title: 'Light, then heavy',
        note: 'Say each pair slowly and feel your mouth change.',
        groups: [
          { label: 'taa, then ṭaa', letters: ['ta', 'tta'] },
          { label: 'seen, then ṣaad', letters: ['seen', 'saad'] },
          { label: 'daal, then ḍaad', letters: ['daal', 'daad'] },
          { label: 'dhaal, then ẓaa', letters: ['dhaal', 'zza'] },
          { label: 'kaaf, then qaaf', letters: ['kaaf', 'qaaf'] },
        ],
      },
    ],
    listen: { surah: 1, from: 6, to: 6, note: 'Listen for the heavy ṣaad and ṭaa in the second word, then the light seen and taa in the third.' },
    check: [
      { q: 'choice', ask: 'Which of these letters is heavy?', answer: 'ṣaad', others: ['seen', 'kaaf'] },
      { q: 'choice', ask: 'Which of these letters is light?', answer: 'taa', others: ['ṭaa', 'qaaf', 'ghayn'] },
      { q: 'choice', ask: 'How many letters are always heavy?', answer: 'Seven', others: ['Five', 'Ten'] },
    ],
    canDo: 'You can pick out the seven full-mouth letters.',
  },
  {
    id: 'articulation',
    stage: 1,
    title: 'Where the sounds come from',
    goal: 'Feel where each letter is made: throat, tongue or lips.',
    minutes: 8,
    explain: [
      'Every letter has its own place in the mouth or throat, called its makhraj. You don’t need to memorise this list. Try each group and feel where it happens.',
      'To find a letter’s place, put a short “a” in front and stop on it, like “ab” or “aḥ”. Where the sound stops is its place.',
      'This is where a teacher helps most, because it’s hard to hear yourself.',
    ],
    blocks: [
      {
        kind: 'groups',
        title: 'From the throat up to the lips',
        groups: [
          { label: 'Bottom of the throat', letters: ['hamza', 'ha'] },
          { label: 'Middle of the throat', letters: ['ayn', 'hha'] },
          { label: 'Top of the throat', letters: ['ghayn', 'kha'] },
          { label: 'Back of the tongue (qaaf furthest back)', letters: ['qaaf', 'kaaf'] },
          { label: 'Middle of the tongue', letters: ['jeem', 'sheen', 'ya'] },
          { label: 'Side of the tongue, against the upper back teeth', letters: ['daad'] },
          { label: 'Tip of the tongue, on the gum behind the upper front teeth', letters: ['laam', 'noon', 'ra'] },
          { label: 'Tip of the tongue, at the roots of the upper front teeth', letters: ['tta', 'daal', 'ta'] },
          { label: 'Tip of the tongue, close behind the front teeth (a whistle)', letters: ['saad', 'zay', 'seen'] },
          { label: 'Tip of the tongue, touching the edges of the upper front teeth', letters: ['zza', 'dhaal', 'tha'] },
          { label: 'Upper front teeth on the lower lip', letters: ['fa'] },
          { label: 'Both lips', letters: ['ba', 'meem', 'waw'] },
        ],
      },
    ],
    check: [
      { q: 'choice', ask: 'Where does ḥaa come from?', answer: 'The middle of the throat', others: ['The lips', 'The tip of the tongue'] },
      { q: 'choice', ask: 'Which letter is made with both lips?', answer: 'meem', others: ['noon', 'raa'] },
      { q: 'choice', ask: 'Which is made further back?', answer: 'qaaf', others: ['kaaf'] },
      { q: 'choice', ask: 'For which letter does the tongue touch the edges of the front teeth?', answer: 'thaa', others: ['seen', 'taa'], because: 'Thaa, dhaal and ẓaa are all made there.' },
    ],
    canDo: 'You know roughly where each letter is made.',
  },
  {
    id: 'joined-shapes',
    stage: 1,
    title: 'Letters in their joined shapes',
    goal: 'Recognise a letter at the start, middle and end of a word.',
    minutes: 10,
    explain: [
      'Arabic letters hold hands. When they join, most keep their head and dots and lose their tail, so look for the head and the dots.',
      'Six letters never join to the letter after them: alif, daal, dhaal, raa, zaay and waw. After one of these, the next letter starts fresh.',
      'Each row shows the letter alone, then at the start, middle and end of a word. Read it from right to left.',
    ],
    blocks: [
      { kind: 'forms', title: 'Letters that change the most', letters: ['ayn', 'ghayn', 'ha', 'kaaf', 'ya', 'meem'] },
      { kind: 'forms', title: 'Letters that keep their head', letters: ['ba', 'ta', 'tha', 'noon', 'jeem', 'hha', 'kha', 'seen', 'sheen', 'saad', 'daad', 'fa', 'qaaf', 'laam', 'tta', 'zza'] },
      { kind: 'forms', title: 'The six that don’t join forward', letters: ['alif', 'daal', 'dhaal', 'ra', 'zay', 'waw'] },
    ],
    check: [
      { q: 'choice', ask: 'Which letter does not join to the one after it?', answer: 'waw', others: ['faa', 'laam'] },
      { q: 'choice', ask: 'When most letters join, what do they lose?', answer: 'Their tail', others: ['Their dots', 'Their head'] },
      { q: 'choice', ask: 'How many letters never join forward?', answer: 'Six', others: ['Three', 'Ten'] },
    ],
    canDo: 'You can spot letters inside a joined word.',
    more: { href: '/quran/learn/joining', label: 'See letters join into everyday words' },
  },

  // ── Stage 2 · Short vowels ────────────────────────────────────────────────
  {
    id: 'fatha',
    stage: 2,
    title: 'Fat-ha: the “a” sound',
    goal: 'Read any letter with a fat-ha.',
    minutes: 8,
    explain: [
      'Fat-ha (also called zabar) is a small slanted line above a letter. It gives a short “a”: one quick count.',
      'Heavy letters make the “a” sound fuller and rounder. It is still short.',
      'Read along the row without stopping. If you get stuck, tap for the sound and carry on.',
    ],
    blocks: [{ kind: 'drill', title: 'Read each one', items: each('short', ALL_LETTERS, ['a']) }],
    check: [
      { q: 'read', item: { d: 'short', l: 'sheen', v: 'a' }, others: [{ d: 'short', l: 'seen', v: 'a' }, { d: 'short', l: 'tha', v: 'a' }] },
      { q: 'read', item: { d: 'short', l: 'qaaf', v: 'a' }, others: [{ d: 'short', l: 'fa', v: 'a' }, { d: 'short', l: 'kaaf', v: 'a' }] },
      { q: 'choice', ask: 'How long is a fat-ha?', answer: 'One quick count', others: ['Two counts', 'Four counts'] },
    ],
    canDo: 'You can read every letter with an “a”.',
  },
  {
    id: 'kasra-dhamma',
    stage: 2,
    title: 'Kasra and dhamma: “i” and “u”',
    goal: 'Read any letter with a kasra or a dhamma.',
    minutes: 10,
    explain: [
      'Kasra (also called zer) is a small line below the letter. It gives a short “i”, as in “bit”.',
      'Dhamma (also called pesh) is a tiny waw above the letter. It gives a short “u”, as in “put”. Round your lips.',
      'Same letter, three sounds: ba, bi, bu.',
    ],
    blocks: [
      { kind: 'drill', title: 'Three sounds, one letter', items: each('short', ['ba', 'ta', 'jeem', 'daal', 'seen', 'laam', 'meem', 'noon']) },
      { kind: 'drill', title: 'With kasra', items: each('short', ALL_LETTERS, ['i']) },
      { kind: 'drill', title: 'With dhamma', items: each('short', ALL_LETTERS, ['u']) },
    ],
    check: [
      { q: 'read', item: { d: 'short', l: 'meem', v: 'i' }, others: [{ d: 'short', l: 'meem', v: 'a' }, { d: 'short', l: 'meem', v: 'u' }] },
      { q: 'read', item: { d: 'short', l: 'ra', v: 'u' }, others: [{ d: 'short', l: 'ra', v: 'i' }, { d: 'short', l: 'zay', v: 'u' }] },
      { q: 'choice', ask: 'Which mark sits below the letter?', answer: 'Kasra (zer)', others: ['Fat-ha (zabar)', 'Dhamma (pesh)'] },
    ],
    canDo: 'You can read ba, bi, bu with any letter.',
    more: { href: '/quran/learn/vowels', label: 'Open the vowel chart' },
  },
  {
    id: 'first-words',
    stage: 2,
    title: 'Your first words',
    goal: 'Blend letters with short vowels into whole words.',
    minutes: 8,
    explain: [
      'Now join the sounds. Read each letter with its vowel, then again a little faster, then in one breath: kha-la-qa, khalaqa.',
      'Every word here is from the Qur’an. Tap one to check yourself and hear it.',
    ],
    blocks: [
      { kind: 'words', title: 'All fat-ha', words: words([87, 2, 2], [79, 28, 1], [104, 2, 2], [90, 3, 3], [96, 12, 2], [111, 2, 6], [113, 3, 5], [113, 5, 5]) },
      { kind: 'words', title: 'Mixed vowels', words: words([114, 2, 1], [112, 1, 2], [114, 6, 1], [86, 5, 4], [79, 13, 2], [92, 8, 3], [87, 19, 1], [109, 6, 3]) },
    ],
    check: [
      { q: 'read-word', ref: [111, 2, 6], others: [[113, 5, 5], [104, 2, 2]] },
      { q: 'read-word', ref: [86, 5, 4], others: [[87, 2, 2], [92, 8, 3]] },
      { q: 'say', ref: [114, 2, 1] },
      { q: 'say', ref: [79, 28, 1] },
    ],
    canDo: 'You can read short words from the Qur’an.',
  },
  {
    id: 'tanween',
    stage: 2,
    title: 'Tanween: double vowels',
    goal: 'Read the “an, in, un” endings.',
    minutes: 8,
    explain: [
      'When the vowel mark at the end of a word is doubled, you add an “n” sound: ban, bin, bun. This is tanween (also called do zabar, do zer and do pesh).',
      'The “an” ending usually has an alif after it. Don’t stretch it when you are reading on; it is just a seat.',
      'Sometimes the two marks sit straight and sometimes slightly staggered. Both are tanween. The noon lessons explain why.',
    ],
    blocks: [
      { kind: 'drill', title: 'An, in, un', items: each('tanween', ['ba', 'ta', 'daal', 'ra', 'seen', 'qaaf', 'laam', 'meem', 'noon']) },
      { kind: 'words', title: 'From the Qur’an', words: words([112, 1, 4], [111, 1, 4], [96, 2, 4], [98, 3, 2], [90, 4, 5], [84, 19, 2], [89, 5, 4], [104, 9, 2], [98, 2, 5], [112, 4, 4]) },
    ],
    check: [
      { q: 'read', item: { d: 'tanween', l: 'daal', v: 'u' }, others: [{ d: 'short', l: 'daal', v: 'u' }, { d: 'tanween', l: 'daal', v: 'i' }] },
      { q: 'read', item: { d: 'tanween', l: 'meem', v: 'i' }, others: [{ d: 'tanween', l: 'meem', v: 'a' }, { d: 'short', l: 'meem', v: 'i' }] },
      { q: 'say', ref: [112, 1, 4] },
    ],
    canDo: 'You can read words that end in -an, -in and -un.',
  },

  // ── Stage 3 · Long and soft sounds ────────────────────────────────────────
  {
    id: 'madd-letters',
    stage: 3,
    title: 'Madd letters: long vowels',
    goal: 'Stretch aa, ee and oo for two counts.',
    minutes: 10,
    explain: [
      'Three letters stretch the vowel before them: alif after a fat-ha (aa), yaa after a kasra (ee), and waw after a dhamma (oo).',
      'Hold it for two counts. Short is one, long is two, and it should be even every time.',
      'In this script the stretching letter carries no mark of its own.',
    ],
    blocks: [
      { kind: 'drill', title: 'Stretch it', items: each('long', ['ba', 'ta', 'hha', 'daal', 'ra', 'seen', 'tta', 'qaaf', 'laam', 'noon']) },
      { kind: 'words', title: 'From the Qur’an', words: words([83, 13, 5], [78, 17, 4], [104, 6, 1], [79, 40, 3], [78, 24, 3], [109, 6, 4], [89, 24, 1], [91, 11, 2], [95, 2, 2], [91, 13, 3], [85, 16, 3], [107, 5, 5], [105, 3, 4]) },
    ],
    listen: { surah: 109, from: 6, to: 6, note: 'Hear the long “ee” in the second and last words.' },
    check: [
      { q: 'read', item: { d: 'long', l: 'noon', v: 'u' }, others: [{ d: 'short', l: 'noon', v: 'u' }, { d: 'long', l: 'noon', v: 'i' }] },
      { q: 'read-word', ref: [83, 13, 5], others: [[78, 17, 4], [89, 24, 1]] },
      { q: 'choice', ask: 'How long do you hold a normal madd?', answer: 'Two counts', others: ['One count', 'Six counts'] },
      { q: 'say', ref: [91, 13, 3] },
    ],
    canDo: 'You can hear and read the difference between short and long.',
  },
  {
    id: 'leen-letters',
    stage: 3,
    title: 'Leen letters: “aw” and “ay”',
    goal: 'Read a soft waw or yaa after a fat-ha.',
    minutes: 6,
    explain: [
      'When a waw or yaa has a sukoon (a small circle, meaning no vowel) and the letter before it has a fat-ha, it becomes soft, or leen: “aw” and “ay”.',
      'Let it glide out easily, without stretching it: yawm, bayt.',
      'Always look at the vowel before it. After a dhamma, waw makes a long “oo”. After a fat-ha, it makes “aw”.',
    ],
    blocks: [
      {
        kind: 'drill',
        title: 'Aw and ay',
        items: (['ba', 'daal', 'seen', 'saad', 'ayn', 'qaaf', 'laam', 'noon'] as const).flatMap(
          (l): Drill[] => [{ d: 'leen', l, v: 'aw' }, { d: 'leen', l, v: 'ay' }],
        ),
      },
      { kind: 'words', title: 'From the Qur’an', words: words([1, 4, 2], [105, 1, 3], [102, 3, 2], [1, 7, 5], [86, 7, 3], [97, 2, 4], [102, 7, 3], [105, 3, 3], [106, 1, 2], [83, 13, 3]) },
    ],
    check: [
      { q: 'read', item: { d: 'leen', l: 'laam', v: 'aw' }, others: [{ d: 'long', l: 'laam', v: 'u' }, { d: 'leen', l: 'laam', v: 'ay' }] },
      { q: 'read-word', ref: [105, 1, 3], others: [[102, 3, 2], [86, 7, 3]] },
      { q: 'say', ref: [1, 4, 2] },
    ],
    canDo: 'You can read soft waw and yaa without stretching them.',
  },

  // ── Stage 4 · Sukoon and shaddah ──────────────────────────────────────────
  {
    id: 'sukoon',
    stage: 4,
    title: 'Sukoon: closing a letter',
    goal: 'Close a sound on a letter that has no vowel.',
    minutes: 10,
    explain: [
      'Sukoon (also called jazm) means the letter has no vowel. Join it to the sound before it: a + b makes “ab”.',
      'Here it is a small circle above the letter. Other prints draw it as a small open hook. It does the same job.',
      'Land on the letter cleanly and move on. Don’t let an extra vowel slip out after it.',
    ],
    blocks: [
      { kind: 'drill', title: 'Close the sound', items: each('closed', ['ta', 'hha', 'seen', 'sheen', 'saad', 'ayn', 'fa', 'kaaf', 'laam', 'meem']) },
      { kind: 'words', title: 'From the Qur’an', words: words([112, 1, 1], [112, 3, 1], [105, 1, 1], [109, 6, 1], [79, 15, 1], [1, 1, 1], [1, 5, 2], [110, 1, 3], [79, 12, 2], [106, 2, 2], [87, 14, 2], [93, 10, 4]) },
    ],
    check: [
      { q: 'read', item: { d: 'closed', l: 'laam', v: 'u' }, others: [{ d: 'closed', l: 'laam', v: 'i' }, { d: 'short', l: 'laam', v: 'u' }] },
      { q: 'read-word', ref: [112, 3, 1], others: [[112, 1, 1], [79, 15, 1]] },
      { q: 'say', ref: [1, 5, 2] },
      { q: 'choice', ask: 'What does a sukoon tell you?', answer: 'This letter has no vowel', others: ['Stretch this letter', 'Say this letter twice'] },
    ],
    canDo: 'You can close a sound without adding a vowel.',
  },
  {
    id: 'qalqalah',
    stage: 4,
    title: 'Qalqalah: the bounce',
    goal: 'Give a small echo to five letters when they have no vowel.',
    minutes: 7,
    explain: [
      'Five letters get a light bounce when they have a sukoon: qaaf, ṭaa, baa, jeem and daal. Without it, the letter gets swallowed.',
      'It is an echo, not a vowel: “ab” with a small bounce, not “aba”.',
      'The bounce is lighter in the middle of a word and stronger when you stop on the letter at the end.',
    ],
    blocks: [
      { kind: 'letters', title: 'The five letters', letters: ['qaaf', 'tta', 'ba', 'jeem', 'daal'] },
      { kind: 'drill', title: 'Bounce lightly', items: each('closed', ['qaaf', 'tta', 'ba', 'jeem', 'daal']) },
      { kind: 'words', title: 'In the middle or at the end', words: words([105, 2, 2], [111, 5, 3], [90, 4, 2], [79, 22, 2], [85, 12, 2], [94, 1, 4], [112, 3, 2], [112, 3, 4]) },
      {
        kind: 'stops',
        title: 'When you stop on the word',
        note: 'These words end in a vowel. When you stop, the vowel goes quiet and the last letter bounces.',
        words: words([113, 1, 4], [113, 2, 4], [113, 3, 5], [113, 5, 5], [112, 1, 4]),
      },
    ],
    listen: { surah: 113, from: 1, to: 3, note: 'Each of these ayahs ends with a bounce: qaaf, qaaf, baa.' },
    check: [
      { q: 'choice', ask: 'Which letter bounces when it has a sukoon?', answer: 'daal', others: ['seen', 'laam'] },
      { q: 'choice', ask: 'Which letter does not bounce?', answer: 'kaaf', others: ['qaaf', 'baa', 'jeem'] },
      { q: 'say-stopped', ref: [113, 1, 4] },
      { q: 'say', ref: [112, 3, 2] },
    ],
    canDo: 'You can hear and make the bounce in Al-Falaq and Al-Ikhlas.',
  },
  {
    id: 'shaddah',
    stage: 4,
    title: 'Shaddah: a doubled letter',
    goal: 'Lean on a letter that carries a shaddah.',
    minutes: 9,
    explain: [
      'Shaddah (also called tashdeed) looks like a tiny “w” above a letter. The letter is said twice in one go: first closed, then with its vowel. ab + ba makes “abba”.',
      'Lean on it. A missed shaddah is an easy slip to make, and it can change a word.',
      'Noon and meem with a shaddah also hum through the nose for two counts. This hum is called ghunnah.',
    ],
    blocks: [
      { kind: 'drill', title: 'Lean on the middle letter', items: each('doubled', ['ba', 'ta', 'daal', 'ra', 'seen', 'laam', 'ya', 'waw']) },
      { kind: 'words', title: 'From the Qur’an', words: words([1, 2, 3], [111, 1, 1], [87, 1, 1], [83, 12, 5], [87, 3, 2], [107, 1, 3], [1, 5, 1], [78, 4, 1]) },
      { kind: 'words', title: 'Hum for two counts', note: 'Noon and meem with a shaddah.', words: words([108, 3, 1], [78, 5, 1], [78, 1, 1], [111, 4, 2]) },
    ],
    check: [
      { q: 'read', item: { d: 'doubled', l: 'ba', v: 'a' }, others: [{ d: 'closed', l: 'ba', v: 'a' }, { d: 'doubled', l: 'ba', v: 'i' }] },
      { q: 'say', ref: [1, 2, 3] },
      { q: 'choice', ask: 'Which letters hum through the nose when they have a shaddah?', answer: 'Noon and meem', others: ['Baa and taa', 'Raa and laam'] },
    ],
    canDo: 'You can read doubled letters and hold a ghunnah.',
  },
]
