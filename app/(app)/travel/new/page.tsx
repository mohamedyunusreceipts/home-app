import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { TripForm } from '@/components/travel/trip-form'

export default async function NewTripPage() {
  await requireHousehold()

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title="New trip" backHref="/travel" backLabel="Back to Travel" />
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-terracotta-700">Trip details</CardTitle>
          </CardHeader>
          <CardContent>
            <TripForm />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
