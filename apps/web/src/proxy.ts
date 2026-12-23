import type { NextRequest } from 'next/server'
import { refreshSession } from './auth/refresh-session'

export function proxy(request: NextRequest) {
  return refreshSession(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
