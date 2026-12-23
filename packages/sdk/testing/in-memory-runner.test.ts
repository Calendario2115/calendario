import { createInMemoryRunner, describeRepositoryContract } from './index'

describeRepositoryContract('in-memory', async () => createInMemoryRunner())
