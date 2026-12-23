import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../..')
const cli = join(root, 'node_modules/.bin/depcruise')

let violations: string[]

beforeAll(() => {
  const { stdout, stderr } = spawnSync(
    cli,
    ['packages', 'apps', '--config', join(root, '.dependency-cruiser.cjs'), '--output-type', 'json'],
    { cwd: join(import.meta.dirname, 'fixtures'), encoding: 'utf8' },
  )
  if (!stdout) throw new Error(stderr)
  const report = JSON.parse(stdout) as { summary: { violations: { from: string; rule: { name: string } }[] } }
  violations = report.summary.violations.map(({ from, rule }) => `${rule.name}: ${from}`)
})

it.each([
  'sdk-no-external: packages/sdk/src/shared/uses-npm.ts',
  'sdk-no-external: packages/sdk/src/shared/uses-node.ts',
  'shared-no-modules: packages/sdk/src/shared/uses-module.ts',
  'module-public-api: packages/sdk/src/modules/b/reaches-inside.ts',
  'one-way-packages: packages/sdk/src/shared/uses-db.ts',
  'one-way-packages: packages/db/src/uses-web.ts',
  'supabase-only-in-auth: apps/web/src/app/uses-supabase.ts',
  'db-only-in-server: apps/web/src/app/uses-db.ts',
  'no-circular: packages/db/src/cycle-a.ts',
  'no-circular: apps/web/src/app/alias-a.ts',
  'package-public-api: packages/db/src/uses-sdk-inside.ts',
  'package-public-api: apps/web/src/server/uses-db-inside.ts',
  'testing-only-in-tests: apps/web/src/app/uses-testing.ts',
])('reports %s', (expected) => {
  expect(violations).toContain(expected)
})

it('accepts allowed imports', () => {
  expect(violations.filter((violation) => /fine|allowed/.test(violation))).toEqual([])
})
