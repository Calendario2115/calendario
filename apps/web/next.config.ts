import type { NextConfig } from 'next'

const config: NextConfig = {
  // Workspace packages export TypeScript sources.
  transpilePackages: ['@korepetycje/db', '@korepetycje/sdk'],
  poweredByHeader: false,
}

export default config
