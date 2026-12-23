'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { getLesson } from '@/lib/quran/lessons'
import { getSurah, LEVELS, type HifzStatus } from '@/lib/quran/surahs'
import { todayKey } from '@/lib/today'

export type ActionResult = { error: string } | { success: true }

function revalidateHifz(surahNumber: number) {
  revalidatePath('/quran/hifz')
  revalidatePath(`/quran/read/${surahNumber}`)
  revalidatePath('/quran/read')
  revalidatePath('/quran')
}

/**
 * Set (upsert) the ḥifẓ status of a surah for the calling user. user_id is taken
 * from the session — never trusted from the client. Validates the surah exists
 * in the dataset and that the status is one of the allowed values. null puts the
 * surah back to "Not started", which is stored as having no row.
 */
export async function setHifzStatus(
  surahNumber: number,
  status: HifzStatus | null,
): Promise<ActionResult> {
  const user = await requireUser()
  const supabase = await createClient()

  if (!getSurah(surahNumber)) {
    return { error: 'Unknown sūrah.' }
  }
  if (status === null) {
    const { error } = await supabase
      .from('quran_hifz')
      .delete()
      .eq('user_id', user.id)
      .eq('surah_number', surahNumber)
    if (error) {
      return { error: `Could not update status: ${error.message}` }
    }
    revalidateHifz(surahNumber)
    return { success: true }
  }
  if (status !== 'learning' && status !== 'memorised') {
    return { error: 'Unknown status.' }
  }

  const { error } = await supabase.from('quran_hifz').upsert(
    {
      user_id: user.id,
      surah_number: surahNumber,
      status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,surah_number' },
  )

  if (error) {
    return { error: `Could not update status: ${error.message}` }
  }

  revalidateHifz(surahNumber)
  return { success: true }
}

/**
 * Record that the user revised a surah today. Upserts the ḥifẓ row, setting
 * last_revised_on to today's date in South Africa.
 */
export async function markRevisedToday(surahNumber: number): Promise<ActionResult> {
  const user = await requireUser()
  const supabase = await createClient()

  if (!getSurah(surahNumber)) {
    return { error: 'Unknown sūrah.' }
  }

  const { error } = await supabase.from('quran_hifz').upsert(
    {
      user_id: user.id,
      surah_number: surahNumber,
      last_revised_on: todayKey(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,surah_number' },
  )

  if (error) {
    return { error: `Could not record revision: ${error.message}` }
  }

  revalidatePath('/quran/hifz')
  return { success: true }
}

/** Add or remove one lesson id in the calling user's completed_lessons. */
async function saveLesson(lessonId: string, done: boolean): Promise<ActionResult> {
  const user = await requireUser()
  if (!getLesson(lessonId) && !LEVELS.some((l) => l.lessonId === lessonId)) {
    return { error: 'Unknown lesson.' }
  }
  const supabase = await createClient()

  const { data: existing, error: readError } = await supabase
    .from('quran_progress')
    .select('completed_lessons')
    .eq('user_id', user.id)
    .maybeSingle<{ completed_lessons: string[] | null }>()

  // Stop here on a failed read: saving would replace all earlier progress.
  if (readError) {
    return { error: `Could not save progress: ${readError.message}` }
  }

  const others = (existing?.completed_lessons ?? []).filter((id) => id !== lessonId)

  const { error } = await supabase.from('quran_progress').upsert(
    {
      user_id: user.id,
      // Kept in the order finished: the last one decides what comes next.
      completed_lessons: done ? [...others, lessonId] : others,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) {
    return { error: `Could not save progress: ${error.message}` }
  }

  revalidatePath('/quran')
  revalidatePath('/quran/lessons')
  return { success: true }
}

/** Mark a lesson done for the calling user. */
export async function completeLesson(lessonId: string): Promise<ActionResult> {
  return saveLesson(lessonId, true)
}

/** Undo completeLesson. */
export async function reopenLesson(lessonId: string): Promise<ActionResult> {
  return saveLesson(lessonId, false)
}
