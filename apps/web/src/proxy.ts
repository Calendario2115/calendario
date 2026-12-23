import type { NextRequest } from 'next/server'
import { refreshSession } from './auth/refresh-session'
import { contentSecurityPolicy } from './content-security-policy'

export async function proxy(request: NextRequest) {
  const policy = contentSecurityPolicy(crypto.randomUUID())
  // Next.js reads the nonce from the request and adds it to its own scripts.
  request.headers.set('content-security-policy', policy)
  const response = await refreshSession(request)
  response.headers.set('content-security-policy', policy)
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
