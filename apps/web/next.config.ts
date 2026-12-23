import type { NextConfig } from 'next'

const config: NextConfig = {
  // Workspace packages export TypeScript sources.
  transpilePackages: ['@korepetycje/db', '@korepetycje/sdk'],
  poweredByHeader: false,
  // Rules for AI tools live in the CLAUDE.md of this repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Content-Security-Policy changes with every request, so src/proxy.ts sets it.
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
  ],
}

export default config
