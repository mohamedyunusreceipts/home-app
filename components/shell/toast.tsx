'use client'

/** One short message at a time, above the bottom bar. Used for good and bad news. */
export function Toast({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 z-[70] w-max max-w-[min(420px,calc(100vw-24px))] -translate-x-1/2 rounded-3xl bg-sage-700 px-[18px] py-[11px] text-center text-[14px] font-semibold text-sage-50 shadow-[0_12px_30px_rgba(0,0,0,.25)]"
      style={{ bottom: 'calc(98px + env(safe-area-inset-bottom))', animation: 'toastIn .25s ease' }}
    >
      {message}
    </div>
  )
}
