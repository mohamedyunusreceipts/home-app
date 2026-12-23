import { Card, CardContent } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SectionNav } from '@/components/home/section-nav'
import { AddSheet, EditSheet } from '@/components/home/action-sheets'
import { RecurringItemForm } from '@/components/home/recurring-item-form'
import { RecurringItemList } from '@/components/home/recurring-item-list'
import { fetchHouseholdMembers } from '@/components/home/members'
import type { ChoreRow } from '@/components/home/map'
import { addChoreAction, deleteRecurringAction, updateRecurringAction } from '../actions'

const COLUMNS =
  'id, household_id, name, assignee_user_id, recurrence_rrule, next_due, last_done_at, last_done_by'

/**
 * Chores and cleaning in one list. They live in two tables with the same
 * columns; showing them apart only raised the question of which to use. New
 * ones are chores, and older cleaning tasks keep working from their own table.
 */
export default async function ChoresPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const load = (table: 'chores' | 'cleaning_tasks') =>
    supabase
      .from(table)
      .select(COLUMNS)
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .returns<ChoreRow[]>()

  const [{ members, names }, chores, cleaning] = await Promise.all([
    fetchHouseholdMembers(),
    load('chores'),
    load('cleaning_tasks'),
  ])

  const rows = [
    ...(chores.data ?? []).map((row) => ({ table: 'chores' as const, row })),
    ...(cleaning.data ?? []).map((row) => ({ table: 'cleaning_tasks' as const, row })),
  ].sort(
    (x, y) =>
      (x.row.next_due ?? '9999').localeCompare(y.row.next_due ?? '9999') ||
      x.row.name.localeCompare(y.row.name),
  )

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Chores & cleaning" backHref="/home" backLabel="Back to House" />
      <SectionNav active="/home/chores" />

      <AddSheet
        label="Add a chore"
        title="Add a chore"
        action={addChoreAction}
        saved="Chore added"
        submitLabel="Add chore"
      >
        <RecurringItemForm members={members} />
      </AddSheet>

      <Card>
        <CardContent>
          <RecurringItemList
            memberNames={names}
            emptyText="No chores yet. Add your first one above."
            rows={rows.map(({ table, row }) => ({
              ...row,
              table,
              assignee: row.assignee_user_id
                ? (names[row.assignee_user_id] ?? 'Assigned')
                : 'Either of us',
              edit: (
                <EditSheet
                  itemName={row.name}
                  title="Edit chore"
                  action={updateRecurringAction.bind(null, table, row.id)}
                  onDelete={deleteRecurringAction.bind(null, table, row.id)}
                  deleteLabel="Delete chore"
                >
                  <RecurringItemForm members={members} row={row} />
                </EditSheet>
              ),
            }))}
          />
        </CardContent>
      </Card>
    </main>
  )
}
