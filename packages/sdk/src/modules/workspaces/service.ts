import type { RequestContext, TransactionRunner, UserId } from '../../shared'
import type { WorkspaceRepository } from './repository'

const PERSONAL_WORKSPACE_NAME = 'Moje korepetycje'

/** Turns a verified user into the context required by every other operation. */
export async function resolveContext(
  runner: TransactionRunner<{ workspaces: WorkspaceRepository }>,
  userId: UserId,
): Promise<RequestContext> {
  const membership = await runner.run(userId, ({ workspaces }) =>
    workspaces.ensurePersonal(userId, PERSONAL_WORKSPACE_NAME),
  )
  return { userId, workspaceId: membership.workspaceId, role: membership.role }
}
