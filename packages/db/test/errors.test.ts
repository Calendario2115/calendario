import { inspect } from 'node:util'
import { grosze, userId } from '@korepetycje/sdk'
import { afterAll, expect, inject, it } from 'vitest'
import { createDbRunner } from '../src'

const runner = createDbRunner(inject('appUrl'))
const offline = createDbRunner('postgres://app_user:hidden-password@127.0.0.1:1/postgres')
afterAll(() => Promise.all([runner.close(), offline.close()]))

const failureOf = (work: Promise<unknown>) =>
  work.then(
    () => expect.unreachable('should have failed'),
    (error: unknown) => inspect(error, { depth: null, showHidden: true }),
  )

it('reports a failed query without the data it carried', async () => {
  const anna = userId(crypto.randomUUID())
  const { workspaceId } = await runner.run(anna, (repos) => repos.workspaces.ensurePersonal(anna, 'Test'))
  const logged = await failureOf(
    runner.run(anna, (repos) => repos.settings.save(workspaceId, { defaultHourlyRate: grosze(-7654321) })),
  )

  expect(logged).toContain('23514')
  expect(logged).toContain('workspace_settings_rate_check')
  expect(logged).not.toContain('7654321')
  expect(logged).not.toContain(workspaceId)
})

it('reports a missing database without the connection details', async () => {
  const logged = await failureOf(offline.run(userId(crypto.randomUUID()), async () => undefined))
  expect(logged).toContain('ECONNREFUSED')
  expect(logged).not.toContain('hidden-password')
})

it('leaves errors thrown by the application unchanged', async () => {
  const error = new Error('from the application')
  await expect(runner.run(userId(crypto.randomUUID()), () => Promise.reject(error))).rejects.toBe(error)
})
