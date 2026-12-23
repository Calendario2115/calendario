import next from 'eslint-config-next/core-web-vitals'
import tseslint from 'typescript-eslint'

const webOnly = (config) => ({ ...config, files: ['apps/web/**/*.{ts,tsx,mjs}'] })

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/.next/**', '**/test-results/**', '**/playwright-report/**', '**/next-env.d.ts', '.superpowers/**', '.claude/**', 'tooling/boundaries/fixtures/**'] },
  ...tseslint.configs.recommended,
  ...next.filter((config) => !Object.keys(config).every((key) => key === 'ignores' || key === 'name')).map(webOnly),
  { files: ['apps/web/**'], settings: { next: { rootDir: 'apps/web' }, react: { version: '19' } }, rules: { '@next/next/no-html-link-for-pages': 'off' } },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    ignores: ['apps/web/src/env.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: 'Zmienne środowiskowe czyta tylko src/env.ts.',
        },
      ],
    },
  },
  // Whatever is printed ends up in server logs.
  { files: ['packages/*/src/**/*.ts', 'apps/web/src/**/*.{ts,tsx}'], rules: { 'no-console': 'error' } },
  { files: ['.dependency-cruiser.cjs'], languageOptions: { globals: { module: 'writable' } } },
  {
    files: ['packages/sdk/src/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'globalThis', { name: 'process', message: 'SDK nie czyta środowiska. Przekaż wartość z zewnątrz.' }],
    },
  },
)
