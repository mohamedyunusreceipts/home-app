import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { ContactsManager } from '@/components/calendar/contacts-manager'
import type { ContactRow } from '@/components/calendar/types'

export default async function BirthdaysPage() {
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: contacts } = await supabase
    .from('contacts')
    .select('id, household_id, name, dob, relationship, gift_ideas_text')
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .order('name', { ascending: true })
    .returns<ContactRow[]>()

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-3xl">
        <ScreenHeader title="Birthdays" backHref="/calendar" backLabel="Back to Calendar" />

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">People</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-sage-600">
              Birthdays you add here show up on the calendar automatically — the next
              upcoming one for each person, every year.
            </p>
            <ContactsManager contacts={contacts ?? []} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
