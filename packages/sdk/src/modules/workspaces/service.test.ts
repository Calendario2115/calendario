import { expect, it } from 'vitest'
import { userId, type TransactionRunner, type UserId, workspaceId } from '../../shared'
import { resolveContext, type WorkspaceRepository } from './index'

const anna = userId('00000000-0000-4000-8000-000000000001')
const annasWorkspace = workspaceId('00000000-0000-4000-8000-0000000000a1')

it('builds the context from the membership of the signed-in user', async () => {
  const names: string[] = []
  const workspaces: WorkspaceRepository = {
    async ensurePersonal(_user, name) {
      names.push(name)
      return { workspaceId: annasWorkspace, role: 'owner' }
    },
  }
  const users: UserId[] = []
  const runner: TransactionRunner<{ workspaces: WorkspaceRepository }> = {
    run: (user, work) => {
      users.push(user)
      return work({ workspaces })
    },
  }

  expect(await resolveContext(runner, anna)).toEqual({ userId: anna, workspaceId: annasWorkspace, role: 'owner' })
  expect(users).toEqual([anna])
  expect(names).toEqual(['Moje korepetycje'])
})
