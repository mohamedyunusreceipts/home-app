import { Card, CardContent } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SectionNav } from '@/components/home/section-nav'
import { AddSheet, EditSheet } from '@/components/home/action-sheets'
import { ShoppingLinkFields } from '@/components/home/simple-fields'
import type { ShoppingLinkRow } from '@/components/home/map'
import { normaliseUrl } from '@/components/home/url'
import {
  addShoppingLinkAction,
  deleteShoppingLinkAction,
  updateShoppingLinkAction,
} from '../actions'

export default async function ShoppingLinksPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('shopping_links')
    .select('id, household_id, label, url, category, notes')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('category', { ascending: true, nullsFirst: false })
    .returns<ShoppingLinkRow[]>()

  const links = rows ?? []

  // Group by category for display.
  const grouped = new Map<string, ShoppingLinkRow[]>()
  for (const link of links) {
    const key = link.category?.trim() || 'Uncategorised'
    const bucket = grouped.get(key)
    if (bucket) bucket.push(link)
    else grouped.set(key, [link])
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pt-2 pb-[120px]">
      <ScreenHeader title="Shopping links" backHref="/home" backLabel="Back to House" />
      <SectionNav active="/home/shopping" />

      <AddSheet
        label="Add a link"
        title="Add a link"
        action={addShoppingLinkAction}
        saved="Link added"
        submitLabel="Add link"
      >
        <ShoppingLinkFields />
      </AddSheet>

      <Card>
        <CardContent className="space-y-4">
          {links.length === 0 ? (
            <p className="text-sage-600">No links yet. Add your first one above.</p>
          ) : (
            [...grouped.entries()].map(([category, items]) => (
              <div key={category} className="space-y-2">
                <h2 className="text-sm font-semibold text-sage-700">{category}</h2>
                <ul className="space-y-2">
                  {items.map((link) => (
                    <li
                      key={link.id}
                      className="flex items-center gap-2 rounded-md border border-sage-200 bg-cream-50 py-2 pr-2 pl-4"
                    >
                      <div className="min-w-0 flex-1">
                        <a
                          href={normaliseUrl(link.url) ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[44px] items-center font-medium break-words text-terracotta-700 hover:underline"
                        >
                          {link.label}
                        </a>
                        {link.notes && (
                          <p className="pb-1 text-sm break-words text-sage-600">{link.notes}</p>
                        )}
                      </div>
                      <EditSheet
                        itemName={link.label}
                        title="Edit link"
                        action={updateShoppingLinkAction.bind(null, link.id)}
                        onDelete={deleteShoppingLinkAction.bind(null, link.id)}
                        deleteLabel="Delete link"
                      >
                        <ShoppingLinkFields row={link} />
                      </EditSheet>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </main>
  )
}
