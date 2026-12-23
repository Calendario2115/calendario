import { type CookieMethodsServer, createServerClient } from '@supabase/ssr'
import { getEnv, isProduction } from '@/env'

export function createAuthClient(cookies: CookieMethodsServer) {
  const { supabaseUrl, supabasePublishableKey } = getEnv()
  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies,
    // The session is only ever used on the server, so scripts in the browser cannot read it.
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: isProduction },
  }).auth
}
