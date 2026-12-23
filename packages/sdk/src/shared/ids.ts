import { InvalidIdError } from './errors'

export type UserId = string & { readonly __brand: 'UserId' }
export type WorkspaceId = string & { readonly __brand: 'WorkspaceId' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function assertUuid(value: string): string {
  if (!UUID.test(value)) throw new InvalidIdError()
  return value
}

export const userId = (value: string): UserId => assertUuid(value) as UserId
export const workspaceId = (value: string): WorkspaceId => assertUuid(value) as WorkspaceId
