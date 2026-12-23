import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/.next/**', '**/next-env.d.ts', '.superpowers/**', '.claude/**', 'tooling/boundaries/fixtures/**'] },
  ...tseslint.configs.recommended,
  { files: ['.dependency-cruiser.cjs'], languageOptions: { globals: { module: 'writable' } } },
  {
    files: ['packages/sdk/src/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', { name: 'process', message: 'SDK nie czyta środowiska. Przekaż wartość z zewnątrz.' }],
    },
  },
)
