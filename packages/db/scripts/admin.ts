import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type postgres from 'postgres'
import { connect } from '../src/connection'
import { isPortablePassword, scramVerifier } from './scram'

export type AppRole = 'app_admin' | 'app_user'

async function withConnection(url: string, work: (sql: postgres.Sql) => Promise<unknown>): Promise<void> {
  const sql = connect(url, { max: 1 })
  try {
    await work(sql)
  } finally {
    await sql.end()
  }
}

/** Runs as app_admin, so that it owns the schema and no function gets the power of the root account. */
export const migrateDatabase = (url: string) =>
  withConnection(url, async (sql) => {
    const [row] = await sql<{ name: string }[]>`select current_user as name`
    if (row?.name !== 'app_admin') throw new Error('Migracje wykonuje tylko rola app_admin. Zobacz README.md.')
    await migrate(drizzle(sql), { migrationsFolder: join(import.meta.dirname, '../migrations') })
  })

/** ALTER ROLE takes no parameters. The verifier contains no quotes, so it is safe to embed. */
export function setPasswordStatement(role: AppRole, password: string): string {
  if (!isPortablePassword(password)) {
    throw new Error(`Hasło roli ${role} może zawierać tylko litery bez polskich znaków, cyfry i symbole, bez spacji.`)
  }
  return `alter role ${role} login password '${scramVerifier(password)}'`
}

/** The only operation that needs the root account. Safe to repeat, for example to change passwords. */
export const setUpRoles = (rootUrl: string, passwords: Record<AppRole, string>) =>
  withConnection(rootUrl, async (sql) => {
    for (const role of ['app_admin', 'app_user'] as const) {
      const statement = setPasswordStatement(role, passwords[role])
      const existing = await sql`select 1 from pg_roles where rolname = ${role}`
      // New roles have no special powers unless they are asked for.
      if (existing.length === 0) await sql.unsafe(`create role ${role}`)
      await sql.unsafe(statement)
    }
    await sql.unsafe(`do $$ begin
      execute format('grant connect, create on database %I to app_admin', current_database());
      execute format('grant connect on database %I to app_user', current_database());
    end $$`)
  })

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(`Brakuje zmiennej środowiskowej ${name}. Opis znajdziesz w README.md.`)
    process.exit(1)
  }
  return value
}
