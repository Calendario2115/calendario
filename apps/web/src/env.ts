export const isProduction = process.env.NODE_ENV === 'production'

export interface Env {
  databaseUrl: string
  supabaseUrl: string
  supabasePublishableKey: string
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  const read = (name: string) => {
    const value = source[name]
    if (!value) throw new Error(`Brakuje zmiennej środowiskowej ${name}. Zobacz apps/web/.env.example.`)
    return value
  }
  return {
    databaseUrl: read('DATABASE_URL'),
    supabaseUrl: read('SUPABASE_URL'),
    supabasePublishableKey: read('SUPABASE_PUBLISHABLE_KEY'),
  }
}

let env: Env | undefined

/** Read on first use, so building the app needs no configuration. */
export function getEnv(): Env {
  env ??= parseEnv(process.env)
  return env
}
