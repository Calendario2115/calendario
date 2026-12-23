import type { UserId } from './ids'

/** Runs work atomically on behalf of a user. A thrown error undoes every write. */
export interface TransactionRunner<Repos> {
  run<T>(userId: UserId, work: (repos: Repos) => Promise<T>): Promise<T>
}
