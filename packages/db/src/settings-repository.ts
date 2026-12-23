import { grosze, type SettingsRepository } from '@korepetycje/sdk'
import { eq } from 'drizzle-orm'
import { workspaceSettings } from './schema'
import type { Transaction } from './transaction'

export function createSettingsRepository(tx: Transaction): SettingsRepository {
  return {
    async find(workspaceId) {
      const [row] = await tx.select().from(workspaceSettings).where(eq(workspaceSettings.workspaceId, workspaceId))
      return row ? { defaultHourlyRate: grosze(row.defaultHourlyRateGrosze) } : null
    },
    async save(workspaceId, settings) {
      const values = { defaultHourlyRateGrosze: settings.defaultHourlyRate }
      await tx
        .insert(workspaceSettings)
        .values({ workspaceId, ...values })
        .onConflictDoUpdate({ target: workspaceSettings.workspaceId, set: values })
    },
  }
}
