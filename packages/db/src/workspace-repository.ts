import { type WorkspaceRepository, workspaceId } from '@korepetycje/sdk'
import { sql } from 'drizzle-orm'
import type { Transaction } from './transaction'

export function createWorkspaceRepository(tx: Transaction): WorkspaceRepository {
  return {
    // The database function reads the user from the transaction, not from the argument.
    async ensurePersonal(_userId, name) {
      const [row] = await tx.execute<{ workspace_id: string; role: 'owner' }>(
        sql`select workspace_id, role from app.ensure_personal_workspace(${name})`,
      )
      if (!row) throw new Error('ensure_personal_workspace returned no rows')
      return { workspaceId: workspaceId(row.workspace_id), role: row.role }
    },
  }
}
