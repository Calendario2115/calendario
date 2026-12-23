import { grosze, userId, type UserId } from '@korepetycje/sdk'
import postgres from 'postgres'
import { afterAll, beforeEach, expect, inject, it } from 'vitest'
import { createDbRunner } from '../src'
import { createRunner } from '../src/runner'

const runner = createDbRunner(inject('appUrl'))
const owner = postgres(inject('ownerUrl'), { max: 1 })
// One connection, so consecutive queries are guaranteed to reuse it.
const app = postgres(inject('appUrl'), { max: 1, prepare: false })
afterAll(() => Promise.all([runner.close(), owner.end(), app.end()]))

const ensure = (user: UserId) => runner.run(user, (repos) => repos.workspaces.ensurePersonal(user, 'Test'))
const actAs = <T>(user: UserId, work: (sql: postgres.TransactionSql) => Promise<T>) =>
  app.begin(async (sql) => {
    await sql`select set_config('app.user_id', ${user}, true)`
    return work(sql)
  })

let anna: UserId
beforeEach(() => {
  anna = userId(crypto.randomUUID())
})

it('creates one workspace when the first requests arrive together', async () => {
  const memberships = await Promise.all(Array.from({ length: 10 }, () => ensure(anna)))
  expect(new Set(memberships.map((m) => m.workspaceId)).size).toBe(1)
  const rows = await owner`select 1 from app.workspace_members where user_id = ${anna}`
  expect(rows).toHaveLength(1)
})

it('forgets the user as soon as the runner finishes', async () => {
  const appRunner = createRunner(app)
  const { workspaceId } = await appRunner.run(anna, (repos) => repos.workspaces.ensurePersonal(anna, 'Test'))
  await appRunner.run(anna, (repos) => repos.settings.save(workspaceId, { defaultHourlyRate: grosze(9000) }))

  expect(await app`select 1 from app.workspace_settings`).toHaveLength(0)
  expect(await app`select app.current_user_id() as id`).toEqual([{ id: null }])
})

it('leaks nothing to the next query on the same connection', async () => {
  const { workspaceId } = await ensure(anna)
  await runner.run(anna, (repos) => repos.settings.save(workspaceId, { defaultHourlyRate: grosze(9000) }))

  expect(await actAs(anna, (sql) => sql`select 1 from app.workspace_settings`)).toHaveLength(1)
  expect(await app`select 1 from app.workspace_settings`).toHaveLength(0)
  expect(await app`select 1 from app.workspace_members`).toHaveLength(0)
  expect(await app`select 1 from app.workspaces`).toHaveLength(0)
})

it('does not let anyone join a workspace on their own', async () => {
  const { workspaceId } = await ensure(anna)
  const intruder = userId(crypto.randomUUID())
  await expect(
    actAs(intruder, (sql) => sql`insert into app.workspace_members values (${workspaceId}, ${intruder}, 'owner')`),
  ).rejects.toThrow('permission denied')
})

it('does not let anyone delete data', async () => {
  await ensure(anna)
  await expect(actAs(anna, (sql) => sql`delete from app.workspace_settings`)).rejects.toThrow('permission denied')
})

it('refuses to create a workspace without a user', async () => {
  await expect(app`select * from app.ensure_personal_workspace('Test')`).rejects.toThrow('missing user')
})

it('has row level security and a workspace on every table', async () => {
  const tables = await owner<{ name: string; rls: boolean; scoped: boolean }[]>`
    select c.relname as name, c.relrowsecurity as rls, exists (
      select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'workspace_id' and a.attnotnull
    ) as scoped
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'app' and c.relkind in ('r', 'p')`

  expect(tables.length).toBeGreaterThanOrEqual(3)
  expect(tables.filter((t) => !t.rls).map((t) => t.name)).toEqual([])
  expect(tables.filter((t) => !t.scoped).map((t) => t.name)).toEqual(['workspaces'])
})

it('gives the application a role that cannot bypass the rules', async () => {
  const [role] = await owner`select rolbypassrls, rolsuper from pg_roles where rolname = 'app_user'`
  expect(role).toEqual({ rolbypassrls: false, rolsuper: false })
  const owned = await owner`select 1 from pg_tables where schemaname = 'app' and tableowner = 'app_user'`
  expect(owned).toHaveLength(0)
})
