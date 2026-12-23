import { expect, it } from 'vitest'
import { parseEnv } from './env'

const complete = {
  DATABASE_URL: 'postgres://app_user:secret-password@localhost/postgres',
  SUPABASE_URL: 'http://127.0.0.1:55321',
  SUPABASE_PUBLISHABLE_KEY: 'secret-key',
}

it('reads the configuration', () => {
  expect(parseEnv(complete)).toEqual({
    databaseUrl: complete.DATABASE_URL,
    supabaseUrl: complete.SUPABASE_URL,
    supabasePublishableKey: complete.SUPABASE_PUBLISHABLE_KEY,
  })
})

it.each(Object.keys(complete))('names %s when it is missing and reveals no values', (name) => {
  const read = () => parseEnv({ ...complete, [name]: '' })
  expect(read).toThrow(name)
  expect(read).not.toThrow(/secret/)
})
