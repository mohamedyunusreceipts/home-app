import Link from 'next/link'
import { ChevronIcon } from '@/components/quran/icons'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { countDone, LESSONS, nextLesson } from '@/lib/quran/lessons'
import { LEVELS } from '@/lib/quran/meta'
import { getCompletedLessons } from './learn/progress'

interface HifzRow {
  surah_number: number
  status: string
}

/** The older level pages, kept as charts to look things up in. */
const CHARTS = LEVELS.filter((l) => l.lessonId !== null && l.href !== null)

const ROW =
  'flex min-h-[64px] items-center gap-3 rounded-[16px] border border-cream-300 bg-cream-50 px-4 py-3 transition-colors hover:bg-cream-100'

export default async function QuranPage() {
  // Auth via requireHousehold (app convention), but progress is keyed per-user.
  const { user } = await requireHousehold()
  const supabase = await createClient()

  const [{ data: hifzRows }, completed] = await Promise.all([
    supabase
      .from('quran_hifz')
      .select('surah_number, status')
      .eq('user_id', user.id)
      .returns<HifzRow[]>(),
    getCompletedLessons(user.id),
  ])

  const memorised = (hifzRows ?? []).filter((r) => r.status === 'memorised').length
  const learning = (hifzRows ?? []).filter((r) => r.status === 'learning').length

  const done = countDone(completed)
  const next = nextLesson([...completed])

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title="Qur'an" />

        <section className="rounded-[22px] bg-[#A9583D] p-[18px] text-cream-50">
          <h2 className="text-[14px] font-medium">Learn to read, step by step</h2>
          <p className="mt-1 font-serif text-[24px] leading-tight font-semibold">
            {next ? `Lesson ${next.number}: ${next.lesson.title}` : 'All lessons done, alhamdulillah'}
          </p>
          <div
            role="progressbar"
            aria-label="Lessons done"
            aria-valuemin={0}
            aria-valuemax={LESSONS.length}
            aria-valuenow={done}
            className="mt-4 h-2 overflow-hidden rounded-full bg-cream-50/25"
          >
            <div className="h-full rounded-full bg-cream-50" style={{ width: `${(done / LESSONS.length) * 100}%` }} />
          </div>
          <p className="mt-1.5 text-[14px]">
            {done} of {LESSONS.length} lessons done
          </p>
          <Link
            href={next ? `/quran/lessons/${next.lesson.id}` : '/quran/read'}
            className="mt-4 flex min-h-[48px] items-center justify-center rounded-full bg-cream-50 px-5 text-[15px] font-semibold text-terracotta-600 hover:opacity-90"
          >
            {!next ? 'Read Qur’an' : done === 0 ? 'Start lesson 1' : `Continue (${next.lesson.minutes} min)`}
          </Link>
          <Link
            href="/quran/lessons"
            className="mt-1 flex min-h-[44px] items-center justify-center text-[14px] font-semibold underline-offset-2 hover:underline"
          >
            See all lessons
          </Link>
        </section>

        <div className="mt-4 space-y-2">
          <Link href="/quran/read" className={ROW}>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-terracotta-900">Read</span>
              <span className="block text-[14px] text-[#8a7163]">All 114 surahs with audio and translation</span>
            </span>
            <ChevronIcon />
          </Link>
          <Link href="/quran/hifz" className={ROW}>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-terracotta-900">Memorise (hifz)</span>
              <span className="block text-[14px] text-[#8a7163]">
                {memorised} memorised, {learning} learning
              </span>
            </span>
            <ChevronIcon />
          </Link>
        </div>

        <h2 className="mt-6 mb-2 text-[15px] font-semibold text-terracotta-900">Charts to look things up</h2>
        <div className="grid grid-cols-2 gap-2">
          {CHARTS.map((c) => (
            <Link
              key={c.level}
              href={c.href ?? '/quran'}
              className="flex min-h-[48px] items-center rounded-[14px] border border-cream-300 bg-cream-50 px-4 text-[14px] font-medium text-terracotta-900 hover:bg-cream-100"
            >
              {c.title}
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}
