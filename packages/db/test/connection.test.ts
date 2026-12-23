import { expect, it } from 'vitest'
import { sslFor } from '../src/connection'

it.each(['127.0.0.1', 'localhost', '[::1]'])('needs no encryption on %s', (host) => {
  expect(sslFor(`postgres://user:pw@${host}:5432/db`)).toBe(false)
})

it('encrypts every remote connection by default', () => {
  expect(sslFor('postgres://user:pw@db.example.com:5432/db')).toBe('require')
})

it.each(['verify-full', 'disable'])('respects an explicit sslmode=%s', (mode) => {
  expect(sslFor(`postgres://user:pw@db.example.com/db?sslmode=${mode}`)).toBe(mode === 'disable' ? false : mode)
})
