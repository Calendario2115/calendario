import { expect, it } from 'vitest'
import { requireRole, type RequestContext } from './context'
import { ForbiddenError } from './errors'
import { userId, workspaceId } from './ids'

const uuid = '7f9c24e8-3b12-4fef-91e0-0123456789ab'
const ctx: RequestContext = { userId: userId(uuid), workspaceId: workspaceId(uuid), role: 'owner' }

it('lets an allowed role through', () => {
  expect(() => requireRole(ctx, ['owner'])).not.toThrow()
})

it('rejects a role that is not allowed', () => {
  expect(() => requireRole(ctx, [])).toThrow(ForbiddenError)
})
