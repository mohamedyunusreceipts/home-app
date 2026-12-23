import { Card, CardContent } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SectionNav } from '@/components/home/section-nav'
import { AddSheet, EditSheet } from '@/components/home/action-sheets'
import { SharedListFields } from '@/components/home/simple-fields'
import { SharedListCard } from '@/components/home/shared-list-card'
import type { SharedListRow } from '@/components/home/map'
import { addSharedListAction, deleteSharedListAction, updateSharedListAction } from '../actions'

export default async function SharedListsPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('shared_lists')
    .select('id, household_id, name, items')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .returns<SharedListRow[]>()

  const lists = rows ?? []

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Shared lists" backHref="/home" backLabel="Back to House" />
      <SectionNav active="/home/lists" />

      <AddSheet
        label="Create a list"
        title="Create a list"
        action={addSharedListAction}
        saved="List created"
        submitLabel="Create list"
      >
        <SharedListFields />
      </AddSheet>

      {lists.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-sage-600">No lists yet. Create your first one above.</p>
          </CardContent>
        </Card>
      ) : (
        lists.map((list) => (
          <SharedListCard
            key={list.id}
            id={list.id}
            name={list.name}
            items={list.items ?? []}
            edit={
              <EditSheet
                itemName={list.name}
                title="Edit list"
                action={updateSharedListAction.bind(null, list.id)}
                onDelete={deleteSharedListAction.bind(null, list.id)}
                deleteLabel="Delete list"
              >
                <SharedListFields row={list} />
              </EditSheet>
            }
          />
        ))
      )}
    </main>
  )
}
