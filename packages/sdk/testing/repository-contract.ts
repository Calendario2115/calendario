import { beforeEach, describe, expect, it } from 'vitest'
import { grosze, userId, type Repositories, type TransactionRunner, type UserId } from '../src'

/** Every implementation of the SDK repositories must pass these tests. */
export function describeRepositoryContract(
  name: string,
  createRunner: () => Promise<TransactionRunner<Repositories>>,
): void {
  describe(`${name}: repository contract`, () => {
    let runner: TransactionRunner<Repositories>
    let anna: UserId
    let marek: UserId

    const workspaceOf = async (user: UserId) =>
      (await runner.run(user, (repos) => repos.workspaces.ensurePersonal(user, 'Test'))).workspaceId

    beforeEach(async () => {
      runner = await createRunner()
      anna = userId(crypto.randomUUID())
      marek = userId(crypto.randomUUID())
    })

    it('creates one personal workspace per user', async () => {
      const create = () => runner.run(anna, (repos) => repos.workspaces.ensurePersonal(anna, 'Test'))
      const first = await create()
      expect(first.role).toBe('owner')
      expect(await create()).toEqual(first)
    })

    it('gives different users different workspaces', async () => {
      expect(await workspaceOf(anna)).not.toBe(await workspaceOf(marek))
    })

    it('finds no settings before the first save and the latest ones after it', async () => {
      const id = await workspaceOf(anna)
      const find = () => runner.run(anna, (repos) => repos.settings.find(id))
      expect(await find()).toBeNull()

      await runner.run(anna, (repos) => repos.settings.save(id, { defaultHourlyRate: grosze(9000) }))
      await runner.run(anna, (repos) => repos.settings.save(id, { defaultHourlyRate: grosze(10000) }))
      expect(await find()).toEqual({ defaultHourlyRate: 10000 })
    })

    it('undoes every write when the work fails', async () => {
      const id = await workspaceOf(anna)
      const failing = runner.run(anna, async (repos) => {
        await repos.settings.save(id, { defaultHourlyRate: grosze(9000) })
        throw new Error('later step failed')
      })
      await expect(failing).rejects.toThrow('later step failed')
      expect(await runner.run(anna, (repos) => repos.settings.find(id))).toBeNull()
    })

    it("hides and protects another user's workspace", async () => {
      const id = await workspaceOf(anna)
      await workspaceOf(marek)
      await runner.run(anna, (repos) => repos.settings.save(id, { defaultHourlyRate: grosze(9000) }))

      expect(await runner.run(marek, (repos) => repos.settings.find(id))).toBeNull()
      await expect(
        runner.run(marek, (repos) => repos.settings.save(id, { defaultHourlyRate: grosze(1) })),
      ).rejects.toThrow()
      expect(await runner.run(anna, (repos) => repos.settings.find(id))).toEqual({ defaultHourlyRate: 9000 })
    })
  })
}
