import type { Repositories, TransactionRunner } from '@korepetycje/sdk'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import type postgres from 'postgres'
import { connect } from './connection'
import { withoutData } from './errors'
import { createSettingsRepository } from './settings-repository'
import { createWorkspaceRepository } from './workspace-repository'

export type DbRunner = TransactionRunner<Repositories> & { close(): Promise<void> }

export function createDbRunner(databaseUrl: string): DbRunner {
  return createRunner(connect(databaseUrl))
}

export function createRunner(client: postgres.Sql): DbRunner {
  const db = drizzle(client)

  return {
    async run(userId, work) {
      try {
        return await db.transaction(async (tx) => {
          // Local to this transaction, so a pooled connection never carries a user over.
          await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`)
          return work({
            workspaces: createWorkspaceRepository(tx),
            settings: createSettingsRepository(tx),
          })
        })
      } catch (error) {
        throw withoutData(error)
      }
    },
    close: () => client.end(),
  }
}
