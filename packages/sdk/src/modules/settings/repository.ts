import type { Grosze, WorkspaceId } from '../../shared'

export interface WorkspaceSettings {
  defaultHourlyRate: Grosze
}

export interface SettingsRepository {
  find(workspaceId: WorkspaceId): Promise<WorkspaceSettings | null>
  save(workspaceId: WorkspaceId, settings: WorkspaceSettings): Promise<void>
}
