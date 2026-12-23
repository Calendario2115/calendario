import type { Role, UserId, WorkspaceId } from '../../shared'

export interface Membership {
  workspaceId: WorkspaceId
  role: Role
}

export interface WorkspaceRepository {
  /** Returns the user's workspace, creating it on first use. Safe to call concurrently. */
  ensurePersonal(userId: UserId, name: string): Promise<Membership>
}
