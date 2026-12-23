'use client'

import { useState } from 'react'
import type { QuestionView } from '@/lib/quran/lesson-types'

function Question({ question, number }: { question: QuestionView; number: number }) {
  const [picked, setPicked] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const right = question.kind === 'choice' && picked === question.answer

  return (
    <li className="py-4 first:pt-1 last:pb-0">
      <p className="text-[15px] font-medium text-terracotta-900">
        {number}. {question.ask}
      </p>
      {question.ar ? (
        <p lang="ar" dir="rtl" className="mt-1 text-center font-arabic text-[40px] leading-[1.8] text-terracotta-900">
          {question.ar}
        </p>
      ) : null}

      {question.kind === 'reveal' ? (
        <button
          type="button"
          onClick={() => setRevealed(!revealed)}
          aria-expanded={revealed}
          className="mt-1 min-h-[44px] w-full rounded-[12px] border border-cream-300 bg-white px-4 text-[15px] font-semibold text-sage-600 hover:bg-cream-100"
        >
          {revealed ? question.answer : 'Show me'}
        </button>
      ) : (
        <>
          <div className={`mt-2 grid gap-2 ${question.arabicOptions ? 'grid-cols-4' : 'grid-cols-1'}`}>
            {question.options.map((option) => {
              const chosen = picked === option
              const tone = !chosen
                ? 'border-cream-300 bg-white text-terracotta-900 hover:bg-cream-100'
                : right
                  ? 'border-[#7A9B7A] bg-[#F1F5F1] text-[#3B523C]'
                  : 'border-terracotta-300 bg-[#FBF2EE] text-terracotta-600'
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPicked(option)}
                  aria-pressed={chosen}
                  className={`min-h-[44px] rounded-[12px] border px-4 py-2 text-[15px] font-medium ${tone}`}
                >
                  {question.arabicOptions ? (
                    <span lang="ar" dir="rtl" className="font-arabic text-[34px] leading-[1.7]">{option}</span>
                  ) : (
                    option
                  )}
                </button>
              )
            })}
          </div>
          <p aria-live="polite" className="mt-2 min-h-[20px] text-[14px] text-[#8a7163]">
            {picked === null ? '' : right ? `Yes, that’s it. ${question.because ?? ''}` : 'Not quite. Have another go.'}
          </p>
        </>
      )}
    </li>
  )
}

export function LessonCheck({ questions }: { questions: QuestionView[] }) {
  return (
    <section className="rounded-[20px] border border-cream-300 bg-cream-50 p-4">
      <h2 className="flex min-h-[44px] items-center text-[16px] font-semibold text-terracotta-900">Check yourself</h2>
      <ol className="divide-y divide-[#F2EBDF]">
        {questions.map((q, i) => (
          <Question key={i} question={q} number={i + 1} />
        ))}
      </ol>
    </section>
  )
}
