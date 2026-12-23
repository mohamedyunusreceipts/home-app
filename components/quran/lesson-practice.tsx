'use client'

import { useState, type ReactNode } from 'react'
import type { AyahView, BlockView, LessonView, Tile } from '@/lib/quran/lesson-types'
import { PlayIcon } from './icons'
import { LessonCheck } from './lesson-check'
import { useSound, type SoundControl } from './use-sound'

const CARD = 'rounded-[20px] border border-cream-300 bg-cream-50 p-4'

function Section({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={CARD}>
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold text-terracotta-900">{title}</h2>
        {action}
      </div>
      {note ? <p className="mb-3 text-[14px] leading-relaxed text-[#8a7163]">{note}</p> : null}
      {children}
    </section>
  )
}

const TILE_TEXT = { letter: 'text-[42px]', syllable: 'text-[36px]', word: 'text-[34px]' } as const
const TILE_GRID = {
  letter: 'grid-cols-3 sm:grid-cols-5',
  syllable: 'grid-cols-3 sm:grid-cols-6',
  word: 'grid-cols-2 sm:grid-cols-3',
} as const

function TileButton({
  tile,
  id,
  size,
  shown,
  onShow,
  sound,
}: {
  tile: Tile
  id: string
  size: keyof typeof TILE_TEXT
  shown: boolean
  onShow: () => void
  sound: SoundControl
}) {
  const playing = sound.playing === id
  return (
    <button
      type="button"
      onClick={() => {
        onShow()
        if (tile.sound) sound.toggle(id, tile.sound.url)
      }}
      className={`flex min-h-[104px] flex-col items-center justify-center rounded-[14px] border bg-white px-2 py-2 transition-colors ${
        playing ? 'border-terracotta-300 bg-[#FBF2EE]' : 'border-cream-300 hover:bg-cream-100'
      }`}
    >
      <span lang="ar" dir="rtl" className={`font-arabic leading-[1.7] text-terracotta-900 ${TILE_TEXT[size]}`}>
        {tile.ar}
      </span>
      <span dir="ltr" className="flex min-h-[22px] items-center gap-1 text-center text-[15px] font-semibold text-sage-600">
        {shown ? tile.say : <span className="text-[14px] font-normal text-[#8a7163]">Tap</span>}
        {tile.sound ? <PlayIcon playing={playing} size={12} /> : null}
      </span>
      {shown && tile.detail ? (
        <span dir="ltr" className="text-center text-[14px] text-[#8a7163]">{tile.detail}</span>
      ) : null}
      {tile.tip ? (
        <span dir="ltr" className="mt-1 text-center text-[14px] leading-snug text-[#8a7163]">{tile.tip}</span>
      ) : null}
    </button>
  )
}

function useShown() {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())
  const [all, setAll] = useState(false)
  return {
    all,
    isShown: (id: string) => all || shown.has(id),
    show: (id: string) => setShown((s) => new Set(s).add(id)),
    toggleAll: () => {
      setAll(!all)
      if (all) setShown(new Set())
    },
  }
}

function ShowAll({ all, onClick }: { all: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={all}
      className="-mr-2 min-h-[44px] shrink-0 rounded-full px-3 text-[14px] font-semibold text-sage-600 hover:bg-cream-100"
    >
      {all ? 'Hide answers' : 'Show all'}
    </button>
  )
}

type ViewOf<K extends BlockView['kind']> = Extract<BlockView, { kind: K }>

function TilesBlock({ block, prefix, sound }: { block: ViewOf<'tiles'> | ViewOf<'groups'>; prefix: string; sound: SoundControl }) {
  const { all, isShown, show, toggleAll } = useShown()
  const size = block.kind === 'tiles' ? block.size : 'letter'
  const grid = (tiles: Tile[], at: string) => (
    <div dir="rtl" className={`grid gap-2 ${TILE_GRID[size]}`}>
      {tiles.map((tile) => {
        const id = `${at}/${tile.id}`
        return (
          <TileButton key={id} id={id} tile={tile} size={size} shown={isShown(id)} onShow={() => show(id)} sound={sound} />
        )
      })}
    </div>
  )
  return (
    <Section title={block.title} note={block.note} action={<ShowAll all={all} onClick={toggleAll} />}>
      {block.kind === 'tiles' ? (
        grid(block.tiles, prefix)
      ) : (
        <div className="space-y-4">
          {block.groups.map((g, i) => (
            <div key={g.label}>
              <h3 className="mb-1.5 text-[14px] font-medium text-[#8a7163]">{g.label}</h3>
              {grid(g.tiles, `${prefix}.${i}`)}
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

const SHAPE_NAMES = ['Alone', 'Start', 'Middle', 'End']

function FormsBlock({ block }: { block: ViewOf<'forms'> }) {
  return (
    <Section title={block.title} note={block.note}>
      <table dir="rtl" className="w-full table-fixed text-center">
        <thead>
          <tr className="text-[14px] text-[#8a7163]">
            {SHAPE_NAMES.map((n) => (
              <th key={n} scope="col" className="pb-1 font-medium">{n}</th>
            ))}
            <th scope="col" className="pb-1 font-medium">Name</th>
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row.name} className="border-t border-[#F2EBDF]">
              {row.shapes.map((shape, i) => (
                <td key={SHAPE_NAMES[i]} lang="ar" className="font-arabic text-[32px] leading-[1.8] text-terracotta-900">
                  {shape}
                </td>
              ))}
              <th scope="row" dir="ltr" className="text-[14px] font-semibold text-sage-600">{row.name}</th>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  )
}

function StopsBlock({ block }: { block: ViewOf<'stops'> }) {
  return (
    <Section title={block.title} note={block.note}>
      <ul className="divide-y divide-[#F2EBDF]">
        {block.rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 py-2">
            <div className="text-[15px] text-[#8a7163]">
              <p>{row.joined}</p>
              <p className="font-semibold text-sage-600">
                <span className="font-normal text-[#8a7163]">stop: </span>
                {row.stopped}
              </p>
            </div>
            <span lang="ar" dir="rtl" className="font-arabic text-[34px] leading-[1.8] text-terracotta-900">
              {row.ar}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function SignsBlock({ block }: { block: ViewOf<'signs'> }) {
  return (
    <Section title={block.title} note={block.note}>
      <ul className="divide-y divide-[#F2EBDF]">
        {block.signs.map((s) => (
          <li key={s.name} className="flex items-center justify-between gap-3 py-2">
            <div>
              <p className="text-[15px] font-semibold text-terracotta-900">{s.name}</p>
              <p className="text-[14px] text-[#8a7163]">{s.meaning}</p>
            </div>
            <span lang="ar" dir="rtl" className="w-16 shrink-0 text-center font-arabic text-[48px] leading-[1.6] text-terracotta-900">
              {s.mark}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function AyahCard({ ayah, prefix, sound }: { ayah: AyahView; prefix: string; sound: SoundControl }) {
  const [picked, setPicked] = useState<number | null>(null)
  const id = `${prefix}/${ayah.id}`
  const playing = sound.playing === id
  const word = picked === null ? null : ayah.words[picked]
  return (
    <article className={`rounded-[14px] border bg-white p-3 ${playing ? 'border-terracotta-300' : 'border-cream-300'}`}>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => sound.toggle(id, ayah.url)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F1F5F1] px-4 text-[14px] font-semibold text-[#3B523C] hover:bg-[#DCE7DC]"
        >
          <PlayIcon playing={playing} />
          {playing ? 'Stop' : 'Listen'}
        </button>
        <p className="text-[14px] text-[#8a7163]">
          {ayah.surahName} {ayah.surah}:{ayah.ayah}
        </p>
      </div>
      <p lang="ar" dir="rtl" className="mt-2 flex flex-wrap gap-x-1">
        {ayah.words.map((w, i) => (
          <button
            key={w.id}
            type="button"
            onClick={() => {
              setPicked(i)
              if (w.sound) sound.toggle(`${id}/${w.id}`, w.sound.url)
            }}
            aria-pressed={picked === i}
            className={`min-h-[44px] min-w-[44px] rounded-[10px] px-1.5 font-arabic text-[32px] leading-[2] text-terracotta-900 ${
              picked === i ? 'bg-[#FBF2EE]' : 'hover:bg-cream-100'
            }`}
          >
            {w.ar}
          </button>
        ))}
      </p>
      <p aria-live="polite" className="mt-1 min-h-[24px] text-[15px] font-semibold text-sage-600">
        {word ? word.say : <span className="font-normal text-[#8a7163]">Tap a word for its sound</span>}
      </p>
      <p className="mt-2 border-t border-[#F2EBDF] pt-2 text-[14px] text-[#8a7163] italic">{ayah.transliteration}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-terracotta-900">{ayah.translation}</p>
    </article>
  )
}

function Ayahs({ ayahs, prefix, sound }: { ayahs: AyahView[]; prefix: string; sound: SoundControl }) {
  return (
    <div className="space-y-2">
      {ayahs.map((a) => (
        <AyahCard key={a.id} ayah={a} prefix={prefix} sound={sound} />
      ))}
    </div>
  )
}

/** Everything interactive in a lesson, sharing one audio player. */
export function LessonPractice({ view }: { view: LessonView }) {
  const sound = useSound()
  return (
    <div className="space-y-3">
      {view.blocks.map((block, i) => {
        const key = `b${i}`
        switch (block.kind) {
          case 'tiles':
          case 'groups':
            return <TilesBlock key={key} prefix={key} block={block} sound={sound} />
          case 'forms':
            return <FormsBlock key={key} block={block} />
          case 'stops':
            return <StopsBlock key={key} block={block} />
          case 'signs':
            return <SignsBlock key={key} block={block} />
          case 'ayahs':
            return (
              <Section key={key} title={block.title} note={block.note}>
                <Ayahs ayahs={block.ayahs} prefix={key} sound={sound} />
              </Section>
            )
        }
      })}

      {view.listen ? (
        <Section title="Listen" note={view.listen.note}>
          <Ayahs ayahs={view.listen.ayahs} prefix="listen" sound={sound} />
        </Section>
      ) : null}

      <LessonCheck questions={view.check} />

      {sound.failed ? (
        <p
          role="alert"
          className="sticky bottom-[96px] z-10 rounded-[14px] border border-terracotta-300 bg-[#FBF2EE] px-4 py-3 text-[14px] text-terracotta-700"
        >
          That recording didn’t load. Check your connection and tap it again. The rest of the lesson works without sound.
        </p>
      ) : null}
    </div>
  )
}
