import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type postgres from 'postgres'
import { connect } from '../src/connection'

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

export const provisionAppUser = (url: string, password: string) =>
  asOwner(url, async (sql) => {
    // ALTER ROLE takes no parameters, so the server builds a safely quoted statement.
    const [row] = await sql<{ statement: string }[]>`
      select format('alter role app_user login password %L', ${password}::text) as statement`
    if (row) await sql.unsafe(row.statement)
  })

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(`Brakuje zmiennej środowiskowej ${name}. Opis znajdziesz w README.md.`)
    process.exit(1)
  }
  return value
}
