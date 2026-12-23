import { beforeEach, expect, it } from 'vitest'
import {
  ForbiddenError,
  grosze,
  InvalidAmountError,
  userId,
  type RequestContext,
  type Role,
  workspaceId,
} from '../../shared'
import { getSettings, type SettingsRunner, updateDefaultHourlyRate, type WorkspaceSettings } from './index'

const ctx: RequestContext = {
  userId: userId('00000000-0000-4000-8000-000000000001'),
  workspaceId: workspaceId('00000000-0000-4000-8000-0000000000a1'),
  role: 'owner',
}
const outsider: RequestContext = { ...ctx, role: 'guest' as Role }

let runner: SettingsRunner

beforeEach(() => {
  const stored = new Map<string, WorkspaceSettings>()
  runner = {
    run: (_user, work) =>
      work({
        settings: {
          find: async (id) => stored.get(id) ?? null,
          save: async (id, settings) => void stored.set(id, settings),
        },
      }),
  }
})

it('starts with 80 zł per hour', async () => {
  expect(await getSettings(runner, ctx)).toEqual({ defaultHourlyRate: 8000 })
})

it('remembers a changed rate', async () => {
  await updateDefaultHourlyRate(runner, ctx, grosze(10000))
  expect(await getSettings(runner, ctx)).toEqual({ defaultHourlyRate: 10000 })
})

it.each([-1, 1_000_001])('rejects a rate of %i grosze', async (rate) => {
  await expect(updateDefaultHourlyRate(runner, ctx, grosze(rate))).rejects.toThrow(InvalidAmountError)
  expect(await getSettings(runner, ctx)).toEqual({ defaultHourlyRate: 8000 })
})

it('is available only to the owner', async () => {
  await expect(getSettings(runner, outsider)).rejects.toThrow(ForbiddenError)
  await expect(updateDefaultHourlyRate(runner, outsider, grosze(9000))).rejects.toThrow(ForbiddenError)
})
