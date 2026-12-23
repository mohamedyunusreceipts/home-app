import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronIcon } from '@/components/quran/icons'
import { LessonDone } from '@/components/quran/lesson-done'
import { LessonPractice } from '@/components/quran/lesson-practice'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { getLesson, LESSONS, SPELLING_KEY, STAGES, TEACHER_NOTE } from '@/lib/quran/lessons'
import { resolveLesson } from '@/lib/quran/resolve-lesson'
import { getCompletedLessons } from '../../learn/progress'

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const found = getLesson(id)
  if (!found) notFound()
  const { lesson, number } = found

  const { user } = await requireHousehold()
  const completed = await getCompletedLessons(user.id)
  const stage = STAGES.find((s) => s.stage === lesson.stage)
  const previous = LESSONS[number - 2]
  const next = LESSONS[number]

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title={`Lesson ${number}`} backHref="/quran/lessons" backLabel="Back to all lessons" />

        <div className="space-y-3">
          <section className="rounded-[20px] bg-[#A9583D] p-[18px] text-cream-50">
            <p className="text-[14px]">
              {stage?.title} · {lesson.minutes} min
            </p>
            <h2 className="mt-1 font-serif text-[24px] leading-tight font-semibold">{lesson.title}</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed">{lesson.goal}</p>
          </section>

          <section className="space-y-2.5 px-1 text-[15px] leading-relaxed text-terracotta-900">
            {lesson.explain.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <details>
              <summary className="flex min-h-[44px] cursor-pointer items-center text-[14px] font-semibold text-sage-600">
                How to read the English spellings
              </summary>
              <dl className="space-y-1 pb-2 text-[14px]">
                {SPELLING_KEY.map((k) => (
                  <div key={k.spelling} className="flex gap-3">
                    <dt className="w-24 shrink-0 font-semibold text-sage-600">{k.spelling}</dt>
                    <dd>{k.meaning}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>

          {/* Keyed so moving to another lesson starts fresh. */}
          <LessonPractice key={`practice-${lesson.id}`} view={resolveLesson(lesson)} />

          <section className="rounded-[20px] border border-[#DCE7DC] bg-[#F1F5F1] p-4 text-[#3B523C]">
            <h2 className="text-[14px] font-semibold">What you can do now</h2>
            <p className="mt-1 text-[15px] leading-relaxed">{lesson.canDo}</p>
          </section>

          {lesson.more ? (
            <Link
              href={lesson.more.href}
              className="flex min-h-[48px] items-center justify-between gap-3 rounded-[16px] border border-cream-300 bg-cream-50 px-4 text-[15px] font-semibold text-terracotta-900 hover:bg-cream-100"
            >
              {lesson.more.label}
              <ChevronIcon />
            </Link>
          ) : null}

          <LessonDone
            key={`done-${lesson.id}`}
            lessonId={lesson.id}
            initialDone={completed.has(lesson.id)}
            previous={previous ? { href: `/quran/lessons/${previous.id}`, label: previous.title } : null}
            next={next ? { href: `/quran/lessons/${next.id}`, label: `Next: ${next.title}` } : null}
          />

          <p className="pt-2 text-[14px] leading-relaxed text-[#8a7163]">{TEACHER_NOTE}</p>
          <p className="text-[14px] leading-relaxed text-[#8a7163]">
            Ayahs are recited by Mishary Alafasy (everyayah.com). Single words come from Quran.com and are said on their own, so follow the full ayah for how words join.
          </p>
        </div>
      </div>
    </main>
  )
}
