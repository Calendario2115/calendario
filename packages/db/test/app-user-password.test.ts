import postgres from 'postgres'
import { expect, inject, it } from 'vitest'
import { setPasswordStatement } from '../scripts/admin'

it('never sends the password itself, because servers log such statements', () => {
  const statement = setPasswordStatement('correct-horse-battery')
  expect(statement).not.toContain('correct-horse-battery')
  expect(statement).toMatch(/^alter role app_user login password 'SCRAM-SHA-256\$4096:[^']+'$/)
})

it('uses a new salt every time', () => {
  expect(setPasswordStatement('same')).not.toBe(setPasswordStatement('same'))
})

it.each(['', 'zażółć', 'line\nbreak'])('rejects a password that could be read differently by a client', (password) => {
  expect(() => setPasswordStatement(password)).toThrow('APP_USER_PASSWORD')
})

it('still checks the password at sign-in', async () => {
  const url = new URL(inject('appUrl'))
  url.password = 'wrong'
  const sql = postgres(url.href, { max: 1 })
  await expect(sql`select 1`).rejects.toThrow('password authentication failed')
  await sql.end()
})
