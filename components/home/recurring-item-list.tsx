import type { ReactNode } from 'react'
import { describeRrule } from '@/lib/rrule'
import { describeDue, formatDateTime } from '@/components/home/format'
import { TickOffButton } from '@/components/home/tick-off-button'
import { isFinished, type RecurringTable } from '@/components/home/map'

function safeDescribe(rrule: string | null): string | null {
  if (!rrule) return null
  try {
    return describeRrule(rrule)
  } catch {
    return null
  }
}

export type RecurringListRow = {
  id: string
  table: RecurringTable
  name: string
  /** Who it's assigned to, when that applies. */
  assignee?: string
  notes?: string | null
  next_due: string | null
  recurrence_rrule: string | null
  last_done_at: string | null
  last_done_by: string | null
  /** The row's edit control. */
  edit: ReactNode
}

/** Chores, cleaning tasks or maintenance reminders with tick-off and edit. */
export function RecurringItemList({
  rows,
  memberNames,
  emptyText,
}: {
  rows: RecurringListRow[]
  memberNames: Record<string, string>
  emptyText: string
}) {
  if (rows.length === 0) {
    return <p className="text-sage-600">{emptyText}</p>
  }

  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const finished = isFinished(row)
        const recurrence = safeDescribe(row.recurrence_rrule)
        return (
          <li
            key={row.id}
            className="rounded-md border border-sage-200 bg-cream-50 px-4 py-3"
          >
            <p
              className={`font-medium break-words ${finished ? 'text-sage-500 line-through' : 'text-sage-900'}`}
            >
              {row.name}
            </p>
            <p className="text-sm text-sage-600">
              {[
                finished ? 'Finished' : describeDue(row.next_due),
                row.assignee,
                recurrence ? `repeats ${recurrence}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {row.notes ? (
              <p className="text-sm break-words whitespace-pre-wrap text-sage-600">{row.notes}</p>
            ) : null}
            {row.last_done_at ? (
              <p className="text-xs text-sage-500">
                Last done {formatDateTime(row.last_done_at)}
                {row.last_done_by ? ` by ${memberNames[row.last_done_by] ?? 'someone'}` : ''}
              </p>
            ) : null}
            <div className="mt-2 flex items-center justify-between gap-2">
              {finished ? (
                <span />
              ) : (
                <TickOffButton
                  table={row.table}
                  id={row.id}
                  name={row.name}
                  due={row.next_due}
                />
              )}
              {row.edit}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
