import { defineConfig, devices } from '@playwright/test'
import { localSupabase, OUTAGE_PORT } from './e2e/local-supabase'

const supabase = localSupabase()
const port = 3100
const env = { SUPABASE_URL: supabase.url, SUPABASE_PUBLISHABLE_KEY: supabase.publishableKey }

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${port}`,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    trace: 'retain-on-failure',
  },
  // Runs the production build without anything specific to a hosting provider.
  webServer: [
    {
      // The build gets no configuration, because it must not need any.
      command: `env -u DATABASE_URL -u SUPABASE_URL -u SUPABASE_PUBLISHABLE_KEY pnpm build && pnpm start --port ${port}`,
      url: `http://localhost:${port}/logowanie`,
      timeout: 120_000,
      env: {
        ...env,
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? 'postgres://app_user:app_user@127.0.0.1:55322/postgres',
      },
    },
    {
      // The same build with a database that does not answer. Started after the first server is ready.
      command: `pnpm start --port ${OUTAGE_PORT}`,
      url: `http://localhost:${OUTAGE_PORT}/logowanie`,
      env: { ...env, DATABASE_URL: 'postgres://app_user:app_user@127.0.0.1:1/postgres' },
    },
  ],
})
