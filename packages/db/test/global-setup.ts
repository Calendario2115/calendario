import postgres from 'postgres'
import type { TestProject } from 'vitest/node'
import { migrateDatabase, provisionAppUser } from '../scripts/admin'

declare module 'vitest' {
  export interface ProvidedContext {
    ownerUrl: string
    appUrl: string
  }
}

const SERVER = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:54330/postgres'
const APP_PASSWORD = 'app_user'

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
    const ownerUrl = new URL(SERVER)
    ownerUrl.pathname = `/${database}`
    const appUrl = new URL(ownerUrl)
    appUrl.username = 'app_user'
    appUrl.password = APP_PASSWORD

    await migrateDatabase(ownerUrl.href)
    await provisionAppUser(ownerUrl.href, APP_PASSWORD)
    project.provide('ownerUrl', ownerUrl.href)
    project.provide('appUrl', appUrl.href)
  } catch (error) {
    await drop()
    throw error
  }
  return drop
}
