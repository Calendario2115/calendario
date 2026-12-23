import { ForbiddenError } from './errors'
import type { UserId, WorkspaceId } from './ids'

export type Role = 'owner'

/** Who is calling and on whose data. Built on the server, never from client input. */
export interface RequestContext {
  userId: UserId
  workspaceId: WorkspaceId
  role: Role
}

export function requireRole(ctx: RequestContext, allowed: readonly Role[]): void {
  if (!allowed.includes(ctx.role)) throw new ForbiddenError()
}
