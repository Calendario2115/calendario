import { isProduction } from './env'

/** Runs only our own scripts and forbids showing the app inside another site. */
export function contentSecurityPolicy(nonce: string): string {
  // React needs eval in development only.
  const development = isProduction ? '' : " 'unsafe-eval'"
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}
