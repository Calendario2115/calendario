import { type NextRequest, NextResponse } from 'next/server'
import { createAuthClient } from './client'

/** Renews an expiring session and passes it both to the page and to the browser. */
export async function refreshSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request })
  const auth = createAuthClient({
    getAll: () => request.cookies.getAll(),
    setAll(changes) {
      for (const { name, value } of changes) request.cookies.set(name, value)
      response = NextResponse.next({ request })
      for (const { name, value, options } of changes) response.cookies.set(name, value, options)
    },
  })
  await auth.getUser()
  return response
}
