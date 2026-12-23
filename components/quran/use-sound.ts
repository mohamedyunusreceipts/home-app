'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface SoundControl {
  /** Id of whatever is playing now, or null. */
  playing: string | null
  /** True after a recording failed to load, until one plays again. */
  failed: boolean
  /** Play a recording; the same id again stops it. */
  toggle: (id: string, url: string) => void
}

function start(
  el: HTMLAudioElement,
  url: string,
  on: { started: () => void; ended: () => void; failed: () => void },
) {
  el.onplaying = on.started
  el.onended = on.ended
  el.onerror = on.failed
  el.src = url
  el.play().catch(on.failed)
}

/** One shared audio player: starting a sound stops the one before it. */
export function useSound(): SoundControl {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const currentRef = useRef<string | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(
    () => () => {
      currentRef.current = null
      audioRef.current?.pause()
      audioRef.current = null
    },
    [],
  )

  const toggle = useCallback((id: string, url: string) => {
    const el = audioRef.current ?? new Audio()
    audioRef.current = el
    const stop = () => {
      currentRef.current = null
      setPlaying(null)
    }
    if (currentRef.current === id) {
      el.pause()
      stop()
      return
    }
    // Ignore late events from a sound that has already been replaced.
    const ifCurrent = (run: () => void) => () => {
      if (currentRef.current === id) run()
    }
    currentRef.current = id
    setPlaying(id)
    start(el, url, {
      started: ifCurrent(() => setFailed(false)),
      ended: ifCurrent(stop),
      failed: ifCurrent(() => {
        stop()
        setFailed(true)
      }),
    })
  }, [])

  return { playing, failed, toggle }
}
