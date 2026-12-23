import { expect, it } from 'vitest'
import { InvalidIdError } from './errors'
import { userId, workspaceId } from './ids'

const uuid = '7f9c24e8-3b12-4fef-91e0-0123456789ab'

it('accepts a uuid', () => {
  expect(userId(uuid)).toBe(uuid)
  expect(workspaceId(uuid)).toBe(uuid)
})

it('rejects anything else', () => {
  expect(() => userId('anna')).toThrow(InvalidIdError)
  expect(() => workspaceId('')).toThrow(InvalidIdError)
})
