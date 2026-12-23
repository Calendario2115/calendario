import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type postgres from 'postgres'
import { connect } from '../src/connection'
import { scramVerifier } from './scram'

/** Operations run by the database owner, never by the application. */
async function asOwner(url: string, work: (sql: postgres.Sql) => Promise<unknown>): Promise<void> {
  const sql = connect(url, { max: 1 })
  try {
    await work(sql)
  } finally {
    await sql.end()
  }
}

export const migrateDatabase = (url: string) =>
  asOwner(url, (sql) => migrate(drizzle(sql), { migrationsFolder: join(import.meta.dirname, '../migrations') }))

/** ALTER ROLE takes no parameters. The verifier contains no quotes, so it is safe to embed. */
export const setPasswordStatement = (password: string) =>
  `alter role app_user login password '${scramVerifier(password)}'`

export const provisionAppUser = (url: string, password: string) =>
  asOwner(url, (sql) => sql.unsafe(setPasswordStatement(password)))

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(`Brakuje zmiennej środowiskowej ${name}. Opis znajdziesz w README.md.`)
    process.exit(1)
  }
  return value
}
