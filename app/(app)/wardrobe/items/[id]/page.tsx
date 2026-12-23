import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { ItemForm, type ItemDefaults } from '@/components/wardrobe/item-form'
import { DeleteItemButton } from '@/components/wardrobe/delete-buttons'
import { ITEM_COLUMNS, type WardrobeItemRow } from '@/components/wardrobe/types'

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: item } = await supabase
    .from('wardrobe_items')
    .select(ITEM_COLUMNS)
    .eq('id', id)
    .eq('household_id', householdId)
    .eq('owner_user_id', user.id)
    .is('deleted_at', null)
    .maybeSingle<WardrobeItemRow>()

  // Only the owner can edit; RLS + the owner filter guarantee this.
  if (!item) notFound()

  const defaults: ItemDefaults = {
    id: item.id,
    category: item.category,
    color: item.color ?? '',
    brand: item.brand ?? '',
    size: item.size ?? '',
    notes: item.notes ?? '',
    season: item.season.join(', '),
    occasion: item.occasion.join(', '),
    photoDriveFileId: item.photo_drive_file_id ?? '',
    visibleToPartner: item.visible_to_partner,
  }

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title="Edit item" backHref="/wardrobe" backLabel="Back to Wardrobe" />

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Item details</CardTitle>
          </CardHeader>
          <CardContent>
            <ItemForm defaults={defaults} ownerUserId={user.id} />
          </CardContent>
        </Card>

        <DeleteItemButton id={item.id} />
      </div>
    </main>
  )
}
