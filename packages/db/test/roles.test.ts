import postgres from 'postgres'
import { afterAll, expect, inject, it } from 'vitest'
import { migrateDatabase, setPasswordStatement } from '../scripts/admin'

const admin = postgres(inject('adminUrl'), { max: 1 })
afterAll(() => admin.end())

it('never sends the password itself, because servers log such statements', () => {
  const statement = setPasswordStatement('app_user', 'correct-horse-battery')
  expect(statement).not.toContain('correct-horse-battery')
  expect(statement).toMatch(/^alter role app_user login password 'SCRAM-SHA-256\$4096:[^']+'$/)
})

it('uses a new salt every time', () => {
  expect(setPasswordStatement('app_user', 'same')).not.toBe(setPasswordStatement('app_user', 'same'))
})

it.each(['', 'zażółć', 'line\nbreak'])('rejects a password that could be read differently by a client', (password) => {
  expect(() => setPasswordStatement('app_user', password)).toThrow('Hasło roli app_user')
})

it('still checks the password at sign-in', async () => {
  const url = new URL(inject('appUrl'))
  url.password = 'wrong'
  const sql = postgres(url.href, { max: 1 })
  await expect(sql`select 1`).rejects.toThrow('password authentication failed')
  await sql.end()
})

it('gives neither role any power over the server', async () => {
  const roles = await admin`
    select rolname, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb, rolreplication
    from pg_roles where rolname in ('app_admin', 'app_user') order by rolname`
  const powerless = {
    rolsuper: false,
    rolbypassrls: false,
    rolcreaterole: false,
    rolcreatedb: false,
    rolreplication: false,
  }
  expect([...roles]).toEqual([
    { rolname: 'app_admin', ...powerless },
    { rolname: 'app_user', ...powerless },
  ])
})

it('makes app_admin the owner of everything in the app schema', async () => {
  const owners = await admin`
    select relowner::regrole::text as owner from pg_class where relnamespace = 'app'::regnamespace
    union select proowner::regrole::text from pg_proc where pronamespace = 'app'::regnamespace
    union select nspowner::regrole::text from pg_namespace where nspname = 'app'`
  expect([...owners]).toEqual([{ owner: 'app_admin' }])
})

it('does not let the application act as the administrator', async () => {
  const app = postgres(inject('appUrl'), { max: 1 })
  await expect(app`set role app_admin`).rejects.toThrow('permission denied')
  await expect(app`create table app.extra (id int)`).rejects.toThrow('permission denied')
  await app.end()
})

it('refuses to migrate as anyone but app_admin', async () => {
  await expect(migrateDatabase(inject('rootUrl'))).rejects.toThrow('app_admin')
})
