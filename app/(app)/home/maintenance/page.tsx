import { Card, CardContent } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SectionNav } from '@/components/home/section-nav'
import { AddSheet, EditSheet } from '@/components/home/action-sheets'
import { MaintenanceForm } from '@/components/home/maintenance-form'
import { RecurringItemList } from '@/components/home/recurring-item-list'
import { fetchHouseholdMembers } from '@/components/home/members'
import type { MaintenanceReminderRow } from '@/components/home/map'
import {
  addMaintenanceReminderAction,
  deleteRecurringAction,
  updateRecurringAction,
} from '../actions'

export default async function MaintenancePage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const [{ names }, { data: rows }] = await Promise.all([
    fetchHouseholdMembers(),
    supabase
      .from('maintenance_reminders')
      .select(
        'id, household_id, item, next_due, recurrence_rrule, notes, attachment_drive_file_id, last_done_at, last_done_by',
      )
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('next_due', { ascending: true, nullsFirst: false })
      .returns<MaintenanceReminderRow[]>(),
  ])

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Maintenance" backHref="/home" backLabel="Back to House" />
      <SectionNav active="/home/maintenance" />

      <AddSheet
        label="Add a reminder"
        title="Add a maintenance reminder"
        action={addMaintenanceReminderAction}
        saved="Reminder added"
        submitLabel="Add reminder"
      >
        <MaintenanceForm />
      </AddSheet>

      <Card>
        <CardContent>
          <RecurringItemList
            memberNames={names}
            emptyText="No maintenance reminders yet. Add your first one above."
            rows={(rows ?? []).map((row) => ({
              ...row,
              name: row.item,
              table: 'maintenance_reminders' as const,
              edit: (
                <EditSheet
                  itemName={row.item}
                  title="Edit reminder"
                  action={updateRecurringAction.bind(null, 'maintenance_reminders', row.id)}
                  onDelete={deleteRecurringAction.bind(null, 'maintenance_reminders', row.id)}
                  deleteLabel="Delete reminder"
                >
                  <MaintenanceForm row={row} />
                </EditSheet>
              ),
            }))}
          />
        </CardContent>
      </Card>
    </main>
  )
}
