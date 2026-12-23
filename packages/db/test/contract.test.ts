import { describeRepositoryContract } from '@korepetycje/sdk/testing'
import { afterAll, inject } from 'vitest'
import { createDbRunner } from '../src'

const runner = createDbRunner(inject('appUrl'))
afterAll(() => runner.close())

describeRepositoryContract('postgres', async () => runner)
