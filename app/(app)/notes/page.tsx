import { ScreenHeader } from '@/components/shell/screen-header'
import { Page } from '@/components/money/blocks'
import { resolveMembers } from '@/components/money/members'
import { requireHousehold } from '@/lib/auth/redirects'
import { createClient } from '@/lib/supabase/server'
import { todayKey } from '@/lib/today'
import { NotesClient, type Note } from './notes-client'

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const { user, householdId } = await requireHousehold()
  const supabase = await createClient()
  const [{ data, error }, members] = await Promise.all([
    supabase
      .from('love_notes')
      .select('id, from_user_id, title, body, written_on')
      .eq('household_id', householdId)
      .order('written_on', { ascending: false })
      .order('created_at', { ascending: false }),
    resolveMembers(supabase, householdId),
  ])
  if (error) throw new Error(error.message)
  const today = todayKey()
  const notes: Note[] = (data ?? []).map((n) => ({
    id: n.id,
    mine: n.from_user_id === user.id,
    from: members.find((m) => m.userId === n.from_user_id)?.name.split(' ')[0] ?? 'Someone',
    title: n.title,
    body: n.body,
    date: n.written_on,
  }))
  const memory = notes.find((n) => n.date.slice(5) === today.slice(5) && n.date < today) ?? null

  return (
    <Page>
      <ScreenHeader title="Notes to each other" />
      <NotesClient notes={notes} memory={memory} today={today} startOpen={(await searchParams).new === '1'} />
    </Page>
  )
}
