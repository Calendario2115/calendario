import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

/** Port of the second server, whose database is down on purpose. */
export const OUTAGE_PORT = 3101

interface LocalSupabase {
  url: string
  publishableKey: string
  secretKey: string
}

/** Reads the local Supabase started by `supabase start`. Refuses to touch any other instance. */
export function localSupabase(): LocalSupabase {
  let output: string
  try {
    output = execFileSync('supabase', ['status', '-o', 'env'], {
      cwd: join(import.meta.dirname, '../../..'),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    throw new Error('Lokalny Supabase nie działa. Uruchom: supabase start')
  }
  const read = (name: string) => {
    const value = new RegExp(`^${name}="?([^"\\n]+)"?$`, 'm').exec(output)?.[1]
    if (!value) throw new Error(`supabase status nie podał ${name}`)
    return value
  }

  const url = read('API_URL')
  if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) {
    throw new Error('Testy zakładają konta, więc działają tylko na lokalnym Supabase.')
  }
  return { url, publishableKey: read('PUBLISHABLE_KEY'), secretKey: read('SECRET_KEY') }
}
