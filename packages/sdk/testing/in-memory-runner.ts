import {
  ForbiddenError,
  type Membership,
  type Repositories,
  type TransactionRunner,
  type UserId,
  type WorkspaceId,
  workspaceId,
  type WorkspaceSettings,
} from '../src'

interface State {
  members: Map<UserId, Membership>
  settings: Map<WorkspaceId, WorkspaceSettings>
}

function repositories(state: State, user: UserId): Repositories {
  const isMember = (id: WorkspaceId) => state.members.get(user)?.workspaceId === id
  return {
    workspaces: {
      async ensurePersonal() {
        const existing = state.members.get(user)
        if (existing) return existing
        const created: Membership = { workspaceId: workspaceId(crypto.randomUUID()), role: 'owner' }
        state.members.set(user, created)
        return created
      },
    },
    settings: {
      async find(id) {
        return isMember(id) ? (state.settings.get(id) ?? null) : null
      },
      async save(id, settings) {
        if (!isMember(id)) throw new ForbiddenError()
        state.settings.set(id, settings)
      },
    },
  }
}

/** Storage for tests. Transactions run one after another, each on a copy of the state. */
export function createInMemoryRunner(): TransactionRunner<Repositories> {
  let state: State = { members: new Map(), settings: new Map() }
  let queue: Promise<unknown> = Promise.resolve()

  return {
    run(user, work) {
      const result = queue.then(async () => {
        const draft: State = { members: new Map(state.members), settings: new Map(state.settings) }
        const value = await work(repositories(draft, user))
        state = draft
        return value
      })
      queue = result.catch(() => undefined)
      return result
    },
  }
}
