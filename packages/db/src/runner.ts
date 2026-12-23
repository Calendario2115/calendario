import type { Repositories, TransactionRunner } from '@korepetycje/sdk'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { createSettingsRepository } from './settings-repository'
import { createWorkspaceRepository } from './workspace-repository'

export type DbRunner = TransactionRunner<Repositories> & { close(): Promise<void> }

export function createDbRunner(databaseUrl: string): DbRunner {
  // Transaction poolers, such as the one in Supabase, do not support prepared statements.
  const client = postgres(databaseUrl, { prepare: false })
  const db = drizzle(client)

  return {
    run: (userId, work) =>
      db.transaction(async (tx) => {
        // Local to this transaction, so a pooled connection never carries a user over.
        await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`)
        return work({
          workspaces: createWorkspaceRepository(tx),
          settings: createSettingsRepository(tx),
        })
      }),
    close: () => client.end(),
  }
}
