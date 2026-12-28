import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export interface CurrentUser {
  id: string
  email?: string
}

/**
 * Returns the currently signed-in user, or null if not signed in. Checks the
 * session token's signature here instead of asking the auth server each time,
 * and only once per request however many components ask.
 * Server-only — do not call from client components.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims.sub) return null
  return { id: data.claims.sub, email: data.claims.email }
})
