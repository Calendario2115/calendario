import {
  grosze,
  type Grosze,
  InvalidAmountError,
  type RequestContext,
  requireRole,
  type TransactionRunner,
} from '../../shared'
import type { SettingsRepository, WorkspaceSettings } from './repository'

export type SettingsRunner = TransactionRunner<{ settings: SettingsRepository }>

const DEFAULT_SETTINGS: WorkspaceSettings = { defaultHourlyRate: grosze(8000) }
/** 10 000 zł per hour. Anything above is a typo. */
const MAX_HOURLY_RATE = 1_000_000

export async function getSettings(runner: SettingsRunner, ctx: RequestContext): Promise<WorkspaceSettings> {
  requireRole(ctx, ['owner'])
  const saved = await runner.run(ctx.userId, ({ settings }) => settings.find(ctx.workspaceId))
  return saved ?? DEFAULT_SETTINGS
}

export async function updateDefaultHourlyRate(
  runner: SettingsRunner,
  ctx: RequestContext,
  rate: Grosze,
): Promise<void> {
  requireRole(ctx, ['owner'])
  if (rate < 0 || rate > MAX_HOURLY_RATE) throw new InvalidAmountError()
  await runner.run(ctx.userId, ({ settings }) => settings.save(ctx.workspaceId, { defaultHourlyRate: rate }))
}
