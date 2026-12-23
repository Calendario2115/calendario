import type { SettingsRepository } from './modules/settings'
import type { WorkspaceRepository } from './modules/workspaces'

/** Everything a storage adapter has to provide. */
export interface Repositories {
  workspaces: WorkspaceRepository
  settings: SettingsRepository
}
