import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { name: 'db', globalSetup: './test/global-setup.ts' } })
