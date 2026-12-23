import postgres from 'postgres'

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

/** The driver connects without encryption unless told otherwise, so remote hosts are opted in here. */
export function sslFor(databaseUrl: string): false | 'require' | 'prefer' | 'verify-full' {
  const url = new URL(databaseUrl)
  switch (url.searchParams.get('sslmode')) {
    case 'disable':
      return false
    case 'prefer':
      return 'prefer'
    case 'verify-full':
      return 'verify-full'
    default:
      return LOCAL_HOSTS.includes(url.hostname) ? false : 'require'
  }
}

export function connect(databaseUrl: string, options: { max?: number } = {}): postgres.Sql {
  return postgres(databaseUrl, {
    ...options,
    ssl: sslFor(databaseUrl),
    // Transaction poolers, such as the one in Supabase, do not support prepared statements.
    prepare: false,
    onnotice: () => {},
  })
}
