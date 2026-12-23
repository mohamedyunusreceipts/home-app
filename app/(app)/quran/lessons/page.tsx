import Link from 'next/link'
import { ChevronIcon, TickIcon } from '@/components/quran/icons'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { countDone, LESSONS, nextLesson, SCRIPT_NOTE, STAGES, TEACHER_NOTE } from '@/lib/quran/lessons'
import { getCompletedLessons } from '../learn/progress'

export default async function LessonsPage() {
  const { user } = await requireHousehold()
  const completed = await getCompletedLessons(user.id)
  const next = nextLesson([...completed])

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title="Lessons" backHref="/quran" backLabel="Back to Qur’an" />

        <p className="text-[15px] leading-relaxed text-terracotta-900">
          {countDone(completed)} of {LESSONS.length} done. Go at your own pace. Every lesson is open, so start wherever suits you.
        </p>
        <p className="mt-2 text-[14px] leading-relaxed text-[#8a7163]">{TEACHER_NOTE}</p>

        {STAGES.map((s) => (
          <section key={s.stage} className="mt-6">
            <h2 className="font-serif text-[19px] font-semibold text-terracotta-900">{s.title}</h2>
            <p className="mb-2 text-[14px] text-[#8a7163]">{s.blurb}</p>
            <ol className="space-y-2">
              {LESSONS.map((lesson, i) => {
                if (lesson.stage !== s.stage) return null
                const done = completed.has(lesson.id)
                const isNext = next?.lesson.id === lesson.id
                return (
                  <li key={lesson.id}>
                    <Link
                      href={`/quran/lessons/${lesson.id}`}
                      className={`flex items-center gap-3.5 rounded-[16px] border bg-cream-50 px-4 py-3 transition-colors hover:bg-cream-100 ${
                        isNext ? 'border-terracotta-300' : 'border-cream-300'
                      }`}
                    >
                      <span
                        className={`flex size-[38px] shrink-0 items-center justify-center rounded-full font-serif text-[16px] font-semibold ${
                          done ? 'bg-[#5F8160] text-cream-50' : 'bg-[#F1F5F1] text-[#3B523C]'
                        }`}
                      >
                        {done ? <TickIcon /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-terracotta-900">
                          {lesson.title}
                          {done ? <span className="sr-only"> (done)</span> : null}
                        </span>
                        <span className="block text-[14px] text-[#8a7163]">
                          {isNext ? 'Up next · ' : ''}
                          {lesson.minutes} min
                        </span>
                      </span>
                      <ChevronIcon />
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}

        <details className="mt-6 rounded-[16px] border border-cream-300 bg-cream-50 px-4">
          <summary className="flex min-h-[48px] cursor-pointer items-center text-[15px] font-semibold text-terracotta-900">
            Used to the 13-line Qur’an?
          </summary>
          <div className="space-y-2 pb-4 text-[14px] leading-relaxed text-terracotta-900">
            {SCRIPT_NOTE.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </details>
      </div>
    </main>
  )
}
