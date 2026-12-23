import { ScreenHeader } from '@/components/shell/screen-header'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { SURAHS, type HifzStatus } from '@/lib/quran/surahs'
import { HifzClient, type HifzState } from './hifz-client'

// Lightweight surah metadata (no ayah text) so the full dataset stays server-side
// and never ships to the client bundle.
const SURAH_META = SURAHS.map((s) => ({
  number: s.number,
  name: s.name,
  englishName: s.englishName,
}))

interface HifzRow {
  surah_number: number
  status: string
  last_revised_on: string | null
}

export default async function HifzPage() {
  const { user } = await requireHousehold()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('quran_hifz')
    .select('surah_number, status, last_revised_on')
    .eq('user_id', user.id)
    .returns<HifzRow[]>()

  const initial: Record<number, HifzState> = {}
  for (const row of rows ?? []) {
    const status: HifzStatus =
      row.status === 'memorised' ? 'memorised' : 'learning'
    initial[row.surah_number] = { status, lastRevisedOn: row.last_revised_on }
  }

  return (
    <main className="min-h-screen px-[22px] pt-2 pb-[120px]">
      <div className="mx-auto max-w-2xl">
        <ScreenHeader title="Ḥifẓ" backHref="/quran" backLabel="Back to Qur’an" />
        <HifzClient initial={initial} surahs={SURAH_META} />
      </div>
    </main>
  )
}
