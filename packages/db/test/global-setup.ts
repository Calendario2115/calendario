import postgres from 'postgres'
import type { TestProject } from 'vitest/node'
import { migrateDatabase, setUpRoles } from '../scripts/admin'

declare module 'vitest' {
  export interface ProvidedContext {
    rootUrl: string
    adminUrl: string
    appUrl: string
  }
}

const SERVER = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:54330/postgres'
// Shared by every test database, because roles belong to the whole server.
const PASSWORDS = { app_admin: 'app_admin', app_user: 'app_user' }

export default async function setup(project: TestProject) {
  const server = postgres(SERVER, { max: 1, connect_timeout: 5, onnotice: () => {} })
  try {
    await server`select 1`
  } catch (cause) {
    await server.end()
    throw new Error('Baza testowa nie działa. Uruchom Docker Desktop, a potem: pnpm db:up', { cause })
  }

  const database = `test_${crypto.randomUUID().replaceAll('-', '')}`
  await server.unsafe(`create database ${database}`)
  const drop = async () => {
    await server.unsafe(`drop database ${database} with (force)`)
    await server.end()
  }

  try {
    const rootUrl = new URL(SERVER)
    rootUrl.pathname = `/${database}`
    const urlFor = (role: keyof typeof PASSWORDS) => {
      const url = new URL(rootUrl)
      url.username = role
      url.password = PASSWORDS[role]
      return url.href
    }

    await setUpRoles(rootUrl.href, PASSWORDS)
    await migrateDatabase(urlFor('app_admin'))
    project.provide('rootUrl', rootUrl.href)
    project.provide('adminUrl', urlFor('app_admin'))
    project.provide('appUrl', urlFor('app_user'))
  } catch (error) {
    await drop()
    throw error
  }
  return drop
}
