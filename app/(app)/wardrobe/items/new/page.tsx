import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { ItemForm, type ItemDefaults } from '@/components/wardrobe/item-form'

const emptyDefaults: ItemDefaults = {
  id: '',
  category: 'top',
  color: '',
  brand: '',
  size: '',
  notes: '',
  season: '',
  occasion: '',
  photoDriveFileId: '',
  visibleToPartner: true,
}

export default async function NewItemPage() {
  const { user } = await requireHousehold()

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title="Add an item" backHref="/wardrobe" backLabel="Back to Wardrobe" />

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Item details</CardTitle>
          </CardHeader>
          <CardContent>
            <ItemForm defaults={emptyDefaults} ownerUserId={user.id} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
