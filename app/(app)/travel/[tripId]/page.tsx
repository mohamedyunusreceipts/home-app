import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { formatDate, formatZarRounded } from '@/components/travel/format'
import { TRIP_STATUS_LABELS, wardrobeItemName } from '@/components/travel/map'
import type {
  TripRow,
  ItineraryItemRow,
  TripExpenseRow,
  PackingListRow,
  PackingItemRow,
  TripDocRow,
  TripOutfitRow,
  TripNoteRow,
  TripWardrobeRow,
} from '@/components/travel/map'
import { TripDetail } from '@/components/travel/trip-detail'

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ tripId: string }>
}) {
  const { tripId } = await params
  const { user, householdId } = await requireHousehold()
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

  const [
    { data: itinerary },
    { data: expenses },
    { data: packingLists },
    { data: docs },
    { data: outfits },
    { data: note },
    { data: memberRows },
    { data: wardrobeRows },
  ] = await Promise.all([
    supabase
      .from('trip_itinerary_items')
      .select('id, trip_id, day, time, title, location, notes, attachment_drive_file_id')
      .eq('trip_id', tripId)
      .is('deleted_at', null)
      .order('day', { ascending: true })
      .order('time', { ascending: true, nullsFirst: true })
      .returns<ItineraryItemRow[]>(),
    supabase
      .from('trip_expenses')
      .select('id, trip_id, date, amount, category, description, also_count_in_monthly_budget')
      .eq('trip_id', tripId)
      .is('deleted_at', null)
      .order('date', { ascending: false })
      .returns<TripExpenseRow[]>(),
    supabase
      .from('packing_lists')
      .select('id, trip_id, name')
      .eq('trip_id', tripId)
      .is('deleted_at', null)
      .order('name', { ascending: true })
      .returns<PackingListRow[]>(),
    supabase
      .from('trip_docs')
      .select('id, trip_id, kind, drive_file_id, expiry_date')
      .eq('trip_id', tripId)
      .is('deleted_at', null)
      .order('kind', { ascending: true })
      .returns<TripDocRow[]>(),
    supabase
      .from('trip_outfits')
      .select('id, trip_id, day, wardrobe_item_ids')
      .eq('trip_id', tripId)
      .is('deleted_at', null)
      .order('day', { ascending: true })
      .returns<TripOutfitRow[]>(),
    supabase
      .from('trip_notes')
      .select('id, trip_id, body_md')
      .eq('trip_id', tripId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle<TripNoteRow>(),
    supabase
      .from('profiles')
      .select('id, display_name, email')
      .returns<{ id: string; display_name: string | null; email: string }[]>(),
    // Names for the outfit planner. RLS leaves out anything the partner keeps
    // private; deleted items are kept so old plans still read properly.
    supabase
      .from('wardrobe_items')
      .select('id, owner_user_id, category, color, brand, deleted_at')
      .eq('household_id', householdId)
      .order('category', { ascending: true })
      .returns<TripWardrobeRow[]>(),
  ])

  const listIds = (packingLists ?? []).map((l) => l.id)
  let packingItems: PackingItemRow[] = []
  if (listIds.length > 0) {
    const { data: itemRows } = await supabase
      .from('packing_items')
      .select('id, list_id, name, packed_by_user_id, packed')
      .in('list_id', listIds)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .returns<PackingItemRow[]>()
    packingItems = itemRows ?? []
  }

  const members = (memberRows ?? []).map((m) => ({
    id: m.id,
    label: m.display_name ?? m.email,
  }))

  const wardrobe = (wardrobeRows ?? []).map((w) => ({
    id: w.id,
    name: wardrobeItemName(w),
    pickable: w.owner_user_id === user.id && w.deleted_at == null,
  }))

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <ScreenHeader
            title={trip.name}
            backHref="/travel"
            backLabel="Back to Travel"
            action={
              <Link
                href={`/travel/${trip.id}/edit`}
                className="inline-flex min-h-[44px] items-center rounded-full border border-cream-300 bg-cream-50 px-4 text-[13px] font-semibold whitespace-nowrap text-[#793F2D]"
              >
                Edit
              </Link>
            }
          />
          <p className="text-sage-600">
            {trip.destination ? `${trip.destination} · ` : ''}
            {TRIP_STATUS_LABELS[trip.status]}
            {trip.start_date ? ` · ${formatDate(trip.start_date)}` : ''}
            {trip.end_date ? ` – ${formatDate(trip.end_date)}` : ''}
            {trip.budget_total != null
              ? ` · ${formatZarRounded(trip.budget_total)} budget`
              : ''}
          </p>
        </div>

        <TripDetail
          tripId={trip.id}
          members={members}
          itinerary={itinerary ?? []}
          expenses={expenses ?? []}
          budgetTotal={trip.budget_total}
          packingLists={packingLists ?? []}
          packingItems={packingItems}
          docs={docs ?? []}
          outfits={outfits ?? []}
          wardrobe={wardrobe}
          note={note ?? null}
        />
      </div>
    </main>
  )
}
