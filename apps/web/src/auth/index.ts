import 'server-only'
import { type UserId, userId } from '@korepetycje/sdk'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createAuthClient } from './client'

export type SignInResult = { ok: true } | { ok: false; reason: 'credentials' | 'unavailable' }

async function auth() {
  const store = await cookies()
  return createAuthClient({
    getAll: () => store.getAll(),
    setAll(changes) {
      try {
        for (const { name, value, options } of changes) store.set(name, value, options)
      } catch {
        // Pages cannot set cookies while rendering. The proxy has already refreshed the session.
      }
    },
  })
}

/** Asks the auth server, because the content of a cookie alone proves nothing. */
export async function getCurrentUserId(): Promise<UserId | null> {
  const { data, error } = await (await auth()).getUser()
  // An outage is not the same as being signed out.
  if (isAuthRetryableFetchError(error)) throw new Error('Auth server unavailable')
  return data.user ? userId(data.user.id) : null
}

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const { error } = await (await auth()).signInWithPassword({ email, password })
  if (!error) return { ok: true }
  return { ok: false, reason: error.status === 400 ? 'credentials' : 'unavailable' }
}

export async function signOut(): Promise<void> {
  await (await auth()).signOut({ scope: 'local' })
}
