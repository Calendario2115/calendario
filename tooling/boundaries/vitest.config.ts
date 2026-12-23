import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: { name: 'boundaries', exclude: [...configDefaults.exclude, 'fixtures/**'] },
})
