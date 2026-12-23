'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { deleteEventAction } from '@/app/(app)/calendar/actions'
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  type CalendarCategory,
  type CalendarEventRow,
  type ManualEventRow,
} from './types'
import {
  addDays,
  bucketByDay,
  buildWeekStrip,
  buildAgenda,
  buildUpcoming,
  dayKeyOf,
  monthLabelUpper,
  timeLabelOf,
  weekStart,
  whenLabel,
} from './month'
import { ConfirmButton, fields } from './action-ui'
import { EventDialog } from './event-dialog'

/** Upcoming events listed before "Show all". */
const UPCOMING_PREVIEW = 8

const agendaHeadingStyle: React.CSSProperties = {
  fontWeight: 600,
  fontSize: 11,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: '#8a7163',
}

interface FocusTimelineProps {
  rows: CalendarEventRow[]
  /** Stored manual events, for the location and notes the calendar view lacks. */
  manualEvents: ManualEventRow[]
  /** Today and the earliest loaded day, 'YYYY-MM-DD' (app timezone). */
  today: string
  historyFrom: string
  /** Event to open straight away (from a /calendar?event=… link). */
  initialEventId: string | null
}

/**
 * Calendar — "Focus Timeline" redesign. A month label + Mon–Sun week strip that
 * steps week by week (today = terracotta pill, event days get a dot), then an
 * agenda from the selected day to the end of its week, then events further
 * ahead. Manual events can be created / edited (event-dialog) and category
 * source filters are preserved.
 */
export function FocusTimeline({
  rows,
  manualEvents,
  today,
  historyFrom,
  initialEventId,
}: FocusTimelineProps) {
  const [active, setActive] = useState<Set<CalendarCategory>>(
    () => new Set(ALL_CATEGORIES),
  )
  const [selected, setSelected] = useState<CalendarEventRow | null>(
    () => rows.find((r) => r.source === 'manual' && r.source_id === initialEventId) ?? null,
  )
  const [day, setDay] = useState(() => (selected ? dayKeyOf(selected.start) : today))
  const [showAll, setShowAll] = useState(false)
  const [editing, setEditing] = useState<{ event: ManualEventRow | null } | null>(null)

  const filtered = useMemo(() => rows.filter((r) => active.has(r.category)), [rows, active])
  const byDay = useMemo(() => bucketByDay(filtered), [filtered])
  const week = useMemo(() => buildWeekStrip(byDay, day, today), [byDay, day, today])
  const agenda = useMemo(() => buildAgenda(byDay, day), [byDay, day])
  const dayGroup = agenda[0]!
  const laterGroups = agenda.slice(1)

  const monday = weekStart(day)
  const isThisWeek = monday === weekStart(today)
  const upcoming = useMemo(() => buildUpcoming(filtered, addDays(monday, 6)), [filtered, monday])
  const upcomingCount = upcoming.reduce((n, m) => n + m.events.length, 0)
  const upcomingShown = showAll
    ? upcoming
    : buildUpcoming(filtered, addDays(monday, 6), UPCOMING_PREVIEW)
  const [year, month] = day.split('-').map(Number)

  /** Step a week; lands on today in the current week, otherwise on Monday. */
  function stepWeek(delta: number) {
    const target = addDays(monday, delta * 7)
    setDay(target === weekStart(today) ? today : target)
  }

  function toggle(cat: CalendarCategory) {
    setActive((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  return (
    <div>
      {/* Month label + week navigation */}
      <div className="flex items-center justify-between gap-2">
        <div
          aria-live="polite"
          style={{
            fontWeight: 600,
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#7A9B7A',
          }}
        >
          {monthLabelUpper(year!, month!)}
        </div>
        <div className="flex items-center">
          {day !== today && (
            <button
              type="button"
              onClick={() => setDay(today)}
              className="min-h-[44px] rounded-full px-3 text-[13px] font-semibold text-[#B36548]"
            >
              Today
            </button>
          )}
          <WeekArrow
            label="Previous week"
            path="M15 18l-6-6 6-6"
            disabled={monday <= historyFrom}
            onClick={() => stepWeek(-1)}
          />
          <WeekArrow label="Next week" path="M9 6l6 6-6 6" onClick={() => stepWeek(1)} />
        </div>
      </div>

      {/* Week strip (Mon–Sun) */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {week.map((d) => (
          <button
            key={d.key}
            type="button"
            onClick={() => setDay(d.key)}
            aria-pressed={d.key === day}
            aria-label={`${dayName(d.key)}${d.hasEvents ? ', has events' : ''}`}
            className="flex min-h-[56px] flex-col items-center rounded-[12px] py-1"
          >
            <span
              style={{
                fontWeight: 600,
                fontSize: 10,
                letterSpacing: '0.06em',
                color: '#B9A98C',
              }}
            >
              {d.weekdayLetter}
            </span>
            <span
              className="mt-1.5 inline-flex items-center justify-center"
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 14,
                background: d.isToday ? '#C77B5C' : 'transparent',
                color: d.isToday ? '#FFFDF9' : '#3F2118',
                boxShadow: d.key === day ? '0 0 0 2px #FFFDF9, 0 0 0 3.5px #C77B5C' : 'none',
              }}
            >
              {d.day}
            </span>
            <span
              aria-hidden="true"
              className="mt-1 rounded-full"
              style={{
                width: 4,
                height: 4,
                background: d.hasEvents ? (d.special ? '#C77B5C' : '#7A9B7A') : 'transparent',
              }}
            />
          </button>
        ))}
      </div>

      <label className="mt-2 flex items-center justify-end gap-2 text-[12px] font-medium text-[#8a7163]">
        Go to date
        <input
          type="date"
          value={day}
          min={historyFrom}
          onChange={(e) => {
            if (e.target.value >= historyFrom) setDay(e.target.value)
          }}
          className="min-h-[44px] rounded-[12px] border border-cream-300 bg-white px-2.5 text-[16px] text-terracotta-900"
        />
      </label>

      {/* Category source filters (preserved) */}
      <div className="mt-4 flex flex-wrap gap-2">
        {ALL_CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat]
          const on = active.has(cat)
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggle(cat)}
              className="inline-flex min-h-[44px] items-center gap-1.5"
              style={{
                borderRadius: 999,
                border: '1px solid #E8DFCE',
                background: on ? '#FFFDF9' : 'transparent',
                padding: '5px 14px',
                fontSize: 12,
                fontWeight: 500,
                color: on ? '#3F2118' : '#8a7163',
                opacity: on ? 1 : 0.6,
              }}
            >
              <span className={`size-2 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </button>
          )
        })}
      </div>

      {/* Agenda grouped by day */}
      <div className="mt-6 space-y-6">
        {/* Selected day */}
        <section>
          <h2 style={agendaHeadingStyle}>
            {day === today ? `TODAY · ${dayGroup.label}` : dayGroup.label}
          </h2>
          <div className="mt-2.5 space-y-2.5">
            {dayGroup.events.length === 0 ? (
              <EmptyRow text={day === today ? 'Nothing planned today.' : 'Nothing planned.'} />
            ) : (
              dayGroup.events.map((ev, i) => (
                <EventRow
                  key={`${ev.source}-${ev.source_id}-${i}`}
                  row={ev}
                  onClick={() => setSelected(ev)}
                />
              ))
            )}
          </div>
        </section>

        {/* Rest of the week */}
        {laterGroups.length > 0 && (
          <section>
            <h2 style={agendaHeadingStyle}>{isThisWeek ? 'LATER THIS WEEK' : 'LATER THAT WEEK'}</h2>
            <div className="mt-2.5 space-y-2.5">
              {laterGroups.flatMap((group) =>
                group.events.map((ev, i) => (
                  <EventRow
                    key={`${group.key}-${ev.source}-${ev.source_id}-${i}`}
                    row={ev}
                    dayPrefix={group.dow}
                    onClick={() => setSelected(ev)}
                  />
                )),
              )}
            </div>
          </section>
        )}

        {/* Events, trips and birthdays after the week on screen */}
        {upcomingShown.map((group) => (
          <section key={group.label}>
            <h2 style={agendaHeadingStyle}>COMING UP · {group.label}</h2>
            <div className="mt-2.5 space-y-2.5">
              {group.events.map((ev) => (
                <EventRow
                  key={`${ev.row.source}-${ev.row.source_id}`}
                  row={ev.row}
                  dayPrefix={ev.label}
                  onClick={() => setSelected(ev.row)}
                />
              ))}
            </div>
          </section>
        ))}
        {!showAll && upcomingCount > UPCOMING_PREVIEW && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="min-h-[44px] w-full text-[13px] font-semibold text-[#5F8160]"
          >
            Show all {upcomingCount} upcoming
          </button>
        )}
      </div>

      {/* Create manual event */}
      <button
        type="button"
        onClick={() => setEditing({ event: null })}
        className="mt-6 flex w-full items-center justify-center gap-2"
        style={{
          borderRadius: 16,
          border: '1px dashed #DBCFB7',
          background: '#FFFDF9',
          padding: '13px 16px',
          fontSize: 14,
          fontWeight: 600,
          color: '#5F8160',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        New event
      </button>

      {/* Selected-event detail */}
      {selected && (
        <EventDetail
          row={selected}
          event={
            selected.source === 'manual'
              ? (manualEvents.find((e) => e.id === selected.source_id) ?? null)
              : null
          }
          onClose={() => setSelected(null)}
          onEdit={(event) => {
            setEditing({ event })
            setSelected(null)
          }}
        />
      )}

      {/* Create/edit manual-event dialog */}
      {editing && (
        <EventDialog
          event={editing.event}
          defaultDay={day}
          onClose={() => setEditing(null)}
          onSaved={(savedDay) => {
            // Make sure the saved event is what's on screen.
            setDay(savedDay >= historyFrom ? savedDay : historyFrom)
            setActive((prev) => new Set(prev).add('manual'))
          }}
        />
      )}
    </div>
  )
}

const DAY_NAME = new Intl.DateTimeFormat('en-ZA', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function dayName(key: string): string {
  return DAY_NAME.format(new Date(`${key}T00:00:00Z`))
}

function WeekArrow({
  label,
  path,
  disabled,
  onClick,
}: {
  label: string
  path: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-full text-[#8a7163] hover:bg-cream-200 disabled:opacity-30"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  )
}

/** A category colour dot in the redesign palette. */
function CategoryDot({ category }: { category: CalendarCategory }) {
  return <span className={`size-2.5 shrink-0 rounded-full ${CATEGORY_META[category].dotClass}`} />
}

function CakeIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#C77B5C"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 6V3" />
      <path d="M4 16v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3" />
      <path d="M4 16c1.3 1.3 2.7 1.3 4 0s2.7-1.3 4 0 2.7 1.3 4 0 2.7-1.3 4 0" />
      <path d="M5 21h14" />
    </svg>
  )
}

/**
 * One agenda event row. In the selected-day group the time sits on the left; in
 * later groups a short day (dayPrefix) sits on the left and the time on the
 * right. Birthdays get the highlighted (terracotta) treatment with
 * a cake icon + "All day".
 */
function EventRow({
  row,
  onClick,
  dayPrefix,
}: {
  row: CalendarEventRow
  onClick: () => void
  dayPrefix?: string
}) {
  const isBirthday = row.category === 'birthdays'
  const time = timeLabelOf(row)
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 text-left"
      style={{
        background: isBirthday ? '#FBF2EE' : '#FFFDF9',
        border: `1px solid ${isBirthday ? '#F4DDD2' : '#E8DFCE'}`,
        borderRadius: 14,
        padding: '11px 14px',
      }}
    >
      {/* Left gutter: DOW (later rows) or time (today rows). */}
      <span
        style={{
          width: 44,
          flexShrink: 0,
          fontWeight: 600,
          fontSize: 12,
          color: isBirthday ? '#B36548' : '#8a7163',
        }}
      >
        {dayPrefix ?? time}
      </span>

      {isBirthday ? <CakeIcon /> : <CategoryDot category={row.category} />}

      <span
        className="min-w-0 flex-1 break-words"
        style={{ fontWeight: 600, fontSize: 14, color: isBirthday ? '#793F2D' : '#3F2118' }}
      >
        {row.title}
      </span>

      {/* Right side: "All day" for birthdays; the time for later non-today rows. */}
      {isBirthday ? (
        <span style={{ fontSize: 12, fontWeight: 500, color: '#B36548' }}>All day</span>
      ) : dayPrefix ? (
        <span style={{ fontSize: 12, fontWeight: 600, color: '#8a7163' }}>{time}</span>
      ) : null}
    </button>
  )
}

function EmptyRow({ text }: { text: string }) {
  return (
    <div
      style={{
        background: '#FFFDF9',
        border: '1px solid #E8DFCE',
        borderRadius: 14,
        padding: '11px 14px',
        fontSize: 13,
        color: '#8a7163',
      }}
    >
      {text}
    </div>
  )
}

// ── Event detail: manual events get edit/delete; others deep-link out. ────────
function EventDetail({
  row,
  event,
  onClose,
  onEdit,
}: {
  row: CalendarEventRow
  /** The stored event behind a manual row. */
  event: ManualEventRow | null
  onClose: () => void
  onEdit: (event: ManualEventRow) => void
}) {
  const meta = CATEGORY_META[row.category]

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-card p-5 ring-1 ring-foreground/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-2.5">
          <CategoryDot category={row.category} />
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-lg text-terracotta-900">{row.title}</h3>
            <p className="text-xs text-sage-500">
              {meta.label} · {whenLabel(row)}
            </p>
            {event?.location && (
              <p className="mt-2 break-words text-sm text-terracotta-900">{event.location}</p>
            )}
            {event?.notes && (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-sage-600">
                {event.notes}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {event ? (
            <>
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="min-h-[44px]"
                style={{ borderRadius: 999, border: '1px solid #E8DFCE', background: '#FFFDF9', padding: '7px 16px', fontSize: 13, fontWeight: 600, color: '#3F2118' }}
              >
                Edit
              </button>
              <ConfirmButton
                action={() => deleteEventAction(fields({ id: event.id }))}
                onDone={onClose}
                doneMessage="Event deleted"
              />
            </>
          ) : (
            row.link &&
            row.category !== 'manual' && (
              <Link
                href={row.link}
                className="inline-flex min-h-[44px] items-center"
                style={{ borderRadius: 999, background: '#C77B5C', padding: '7px 16px', fontSize: 13, fontWeight: 600, color: '#FFFDF9' }}
              >
                Open in {meta.label}
              </Link>
            )
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px]"
            style={{ borderRadius: 999, padding: '7px 16px', fontSize: 13, fontWeight: 600, color: '#8a7163' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
