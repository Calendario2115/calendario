/** Architecture boundaries described in CLAUDE.md. Paths are relative to the repository root. */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'sdk-no-external',
      comment: 'SDK ma tylko własny kod: bez npm, modułów Node i innych pakietów.',
      severity: 'error',
      from: { path: '^packages/sdk/src/', pathNot: '\\.test\\.ts$' },
      to: { pathNot: '^packages/sdk/src/' },
    },
    {
      name: 'shared-no-modules',
      comment: 'Rdzeń nie zna żadnego modułu.',
      severity: 'error',
      from: { path: '^packages/sdk/src/shared/' },
      to: { path: '^packages/sdk/src/modules/' },
    },
    {
      name: 'module-public-api',
      comment: 'Z innego modułu importuj tylko jego index.ts.',
      severity: 'error',
      from: { path: '^packages/sdk/src/modules/([^/]+)/' },
      to: {
        path: '^packages/sdk/src/modules/',
        pathNot: ['^packages/sdk/src/modules/$1/', '^packages/sdk/src/modules/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'package-public-api',
      comment: 'Z innego pakietu importuj tylko to, co eksportuje, a nie jego pliki wewnętrzne.',
      severity: 'error',
      from: { path: '^(packages/[^/]+|apps/[^/]+)/' },
      to: {
        path: '^packages/[^/]+/',
        pathNot: ['^$1/', '^packages/[^/]+/src/index\\.ts$', '^packages/sdk/testing/index\\.ts$', '(^|/)node_modules/'],
      },
    },
    {
      name: 'testing-only-in-tests',
      comment: 'Narzędzia testowe SDK nie trafiają do kodu produkcyjnego.',
      severity: 'error',
      from: { path: '^(packages|apps)/', pathNot: ['\\.test\\.tsx?$', '^packages/sdk/testing/', '^packages/db/test/'] },
      to: { path: '^(packages/sdk/testing/|@korepetycje/sdk/testing)' },
    },
    {
      name: 'one-way-packages',
      comment: 'Kierunek zależności: apps/web → packages/db → packages/sdk.',
      severity: 'error',
      from: { path: '^packages/sdk/' },
      to: { path: '^(packages/db/|apps/|@korepetycje/(db|web))' },
    },
    {
      name: 'one-way-packages',
      comment: 'Kierunek zależności: apps/web → packages/db → packages/sdk.',
      severity: 'error',
      from: { path: '^packages/db/' },
      to: { path: '^(apps/|@korepetycje/web)' },
    },
    {
      name: 'supabase-only-in-auth',
      comment: 'Supabase służy tylko do logowania i jest schowane w apps/web/src/auth.',
      severity: 'error',
      from: { path: '^(packages|apps)/', pathNot: '^apps/web/(src/auth|e2e)/' },
      to: { path: '(^|/)@supabase/' },
    },
    {
      name: 'db-only-in-server',
      comment: 'Bazę składa z aplikacją tylko apps/web/src/server.',
      severity: 'error',
      from: { path: '^apps/web/src/', pathNot: '^apps/web/src/server/' },
      to: { path: '^(packages/db/|@korepetycje/db)' },
    },
    {
      name: 'no-circular',
      comment: 'Bez zależności w kółko.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(\\.next|test-results|playwright-report)/' },
    tsPreCompilationDeps: true,
    // Resolves the "@/" alias, so that rules and cycles are checked through it as well.
    tsConfig: { fileName: 'apps/web/tsconfig.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'node', 'default', 'types'] },
  },
}
