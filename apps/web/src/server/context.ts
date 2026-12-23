import 'server-only'
import { type RequestContext, resolveContext } from '@korepetycje/sdk'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getCurrentUserId } from '@/auth'
import { getRunner } from './runner'

/** Who is asking and on whose data. Sends anyone without a session to the sign-in page. */
export const requireContext = cache(async (): Promise<RequestContext> => {
  const user = await getCurrentUserId()
  if (!user) redirect('/logowanie')
  return resolveContext(getRunner(), user)
})
