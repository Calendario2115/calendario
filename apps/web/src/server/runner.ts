import 'server-only'
import { createDbRunner, type DbRunner } from '@korepetycje/db'
import { getEnv } from '@/env'

// Kept on globalThis so that reloading modules in development does not open new connections.
const shared = globalThis as typeof globalThis & { __dbRunner?: DbRunner }

export function getRunner(): DbRunner {
  shared.__dbRunner ??= createDbRunner(getEnv().databaseUrl)
  return shared.__dbRunner
}
