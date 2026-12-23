'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { completeLesson, reopenLesson } from '@/app/(app)/quran/actions'
import { useShell } from '@/components/shell/shell-context'
import { TickIcon } from './icons'

interface LinkTo {
  href: string
  label: string
}

/** Mark as done (and undo), with the way back and forward. */
export function LessonDone({
  lessonId,
  initialDone,
  previous,
  next,
}: {
  lessonId: string
  initialDone: boolean
  previous: LinkTo | null
  next: LinkTo | null
}) {
  const { showToast } = useShell()
  const [done, setDone] = useState(initialDone)
  const [pending, startTransition] = useTransition()

  function save(value: boolean) {
    startTransition(async () => {
      try {
        const result = await (value ? completeLesson(lessonId) : reopenLesson(lessonId))
        if ('error' in result) {
          showToast(result.error)
          return
        }
        setDone(value)
        showToast(value ? 'Lesson done. Well done!' : 'Marked as not done')
      } catch {
        showToast('Could not save. Check your connection and try again.')
      }
    })
  }

  const primary = 'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#5F8160] px-5 text-[15px] font-semibold text-cream-50 hover:opacity-90 disabled:opacity-60'
  const quiet = 'inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-cream-300 bg-cream-50 px-4 text-[14px] font-semibold hover:bg-cream-100'

  return (
    <div className="space-y-2">
      {done ? (
        <>
          <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#DCE7DC] bg-[#F1F5F1] py-1 pr-2 pl-4 text-[#3B523C]">
            <span className="inline-flex items-center gap-2 text-[15px] font-semibold">
              <TickIcon /> Done
            </span>
            <button
              type="button"
              onClick={() => save(false)}
              disabled={pending}
              className="min-h-[44px] rounded-full px-3 text-[14px] font-medium underline underline-offset-2 disabled:opacity-60"
            >
              Mark as not done
            </button>
          </div>
          {next ? (
            <Link href={next.href} className={primary}>
              {next.label}
            </Link>
          ) : null}
        </>
      ) : (
        <button type="button" onClick={() => save(true)} disabled={pending} className={primary}>
          {pending ? 'Saving…' : 'Mark as done'}
        </button>
      )}

      <nav aria-label="Lessons" className="flex gap-2">
        {previous ? (
          <Link href={previous.href} className={`${quiet} text-[#8a7163]`}>Previous</Link>
        ) : null}
        <Link href="/quran/lessons" className={`${quiet} text-[#8a7163]`}>All lessons</Link>
        {next && !done ? (
          <Link href={next.href} className={`${quiet} text-terracotta-600`}>Next</Link>
        ) : null}
      </nav>
    </div>
  )
}
