import { DrizzleQueryError } from 'drizzle-orm'
import postgres from 'postgres'

/**
 * Replaces driver errors, which carry query values and whole rows and would end up in server logs.
 * Keeps only what helps to find the cause. Never attach the original error as `cause`.
 */
export class DatabaseError extends Error {
  constructor(
    readonly code: string,
    readonly constraint?: string,
  ) {
    super(`Database error ${code}${constraint ? ` (${constraint})` : ''}`)
    this.name = 'DatabaseError'
  }
}

export function withoutData(error: unknown): unknown {
  const source = error instanceof DrizzleQueryError ? error.cause : error
  if (source instanceof postgres.PostgresError) return new DatabaseError(source.code, source.constraint_name)
  // Connection problems are plain errors to which the driver adds the query and its parameters.
  if (source instanceof Error && 'query' in source && 'parameters' in source) {
    return new DatabaseError('code' in source ? String(source.code) : 'unknown')
  }
  return error instanceof DrizzleQueryError ? new DatabaseError('unknown') : error
}
