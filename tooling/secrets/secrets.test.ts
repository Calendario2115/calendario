import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { findSecrets, isForbiddenFile } from './find-secrets'

const root = join(import.meta.dirname, '../..')
const jwt = (payload: object) =>
  ['{"alg":"HS256"}', JSON.stringify(payload)].map((part) => Buffer.from(part).toString('base64url')).join('.') +
  '.c2lnbmF0dXJlLXNpZ25hdHVyZQ'

// Assembled at run time, so that this file does not look like a leak itself.
it.each([
  ['supabase secret key', 'sb_' + 'secret_abcdefghijklmnopqrstuv'],
  ['supabase service_role token', jwt({ role: 'service_role' })],
  ['database password', 'postgres://' + 'app_user:s3cret@db.abc.supabase.co:5432/postgres'],
  ['private key', '-----BEGIN ' + 'PRIVATE KEY-----'],
  ['github token', 'gh' + 'p_' + 'a'.repeat(36)],
])('finds a %s and does not repeat it', (kind, secret) => {
  expect(findSecrets(`first line\nconst x = "${secret}"`)).toEqual([{ kind, line: 2 }])
})

it.each([
  'postgres://postgres:postgres@127.0.0.1:55322/postgres',
  'postgres://user:pw@db.example.com/db',
  'postgres://user:${password}@db.abc.supabase.co/db',
  'SUPABASE_PUBLISHABLE_KEY=',
  jwt({ role: 'anon' }),
])('accepts %s', (text) => {
  expect(findSecrets(text)).toEqual([])
})

it('forbids environment files except the example', () => {
  expect(['.env', 'apps/web/.env.local', '.env.production'].every(isForbiddenFile)).toBe(true)
  expect(isForbiddenFile('apps/web/.env.example')).toBe(false)
})

it('finds none in this repository', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((file) => file && existsSync(join(root, file)))

  expect(files.length).toBeGreaterThan(50)
  const problems = files.flatMap((file) => [
    ...(isForbiddenFile(file) ? [`${file}: environment file`] : []),
    ...findSecrets(readFileSync(join(root, file), 'utf8')).map(({ kind, line }) => `${file}:${line}: ${kind}`),
  ])
  expect(problems).toEqual([])
})
