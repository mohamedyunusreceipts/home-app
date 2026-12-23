import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { WardrobeTabs } from '@/components/wardrobe/tabs'
import { PreferencesForm } from '@/components/wardrobe/preferences-form'
import type { WardrobePreferencesRow } from '@/components/wardrobe/types'

export default async function PreferencesPage() {
  const { user } = await requireHousehold()
  const supabase = await createClient()

  // Per-user row — RLS gates it to the caller (user_id = auth.uid()).
  const { data: prefs } = await supabase
    .from('wardrobe_preferences')
    .select('user_id, sizes, style_notes_md')
    .eq('user_id', user.id)
    .maybeSingle<WardrobePreferencesRow>()

  const sizesObj = (prefs?.sizes ?? {}) as Record<string, unknown>
  const initialSizes = Object.entries(sizesObj).map(([key, value]) => ({
    key,
    value: value == null ? '' : String(value),
  }))

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <ScreenHeader title="Sizes &amp; preferences" backHref="/wardrobe" backLabel="Back to Wardrobe" />
          <WardrobeTabs active="/wardrobe/preferences" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">
              Your sizes &amp; style
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-sage-600">
              Only you can see these. Add anything worth remembering — clothing
              sizes, ring size, watch band, and so on.
            </p>
            <PreferencesForm initialSizes={initialSizes} initialNotes={prefs?.style_notes_md ?? ''} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
