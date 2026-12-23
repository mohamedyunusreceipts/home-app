import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { TripForm } from '@/components/travel/trip-form'
import { DeleteTripButton } from '@/components/travel/delete-trip-button'
import type { TripRow } from '@/components/travel/map'

export default async function EditTripPage({
  params,
}: {
  params: Promise<{ tripId: string }>
}) {
  const { tripId } = await params
  const { householdId } = await requireHousehold()
  const supabase = await createClient()

  const { data: trip } = await supabase
    .from('trips')
    .select(
      'id, household_id, name, destination, start_date, end_date, status, budget_total, cover_image_drive_file_id',
    )
    .eq('id', tripId)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .maybeSingle<TripRow>()

  if (!trip) notFound()

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader
          title="Edit trip"
          backHref={`/travel/${trip.id}`}
          backLabel="Back to trip"
        />
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Trip details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <TripForm trip={trip} />
            <DeleteTripButton tripId={trip.id} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
