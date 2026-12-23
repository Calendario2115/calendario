'use server'

import { InvalidAmountError, parsePln, updateDefaultHourlyRate } from '@korepetycje/sdk'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { signOut } from '@/auth'
import { requireContext } from '@/server/context'
import { getRunner } from '@/server/runner'

export interface RateState {
  /** What the person typed, so that a mistake can be corrected instead of retyped. */
  rate: string
  status?: 'saved' | 'invalid'
}

export async function saveRateAction(_previous: RateState, form: FormData): Promise<RateState> {
  const ctx = await requireContext()
  const rate = String(form.get('rate') ?? '')
  try {
    await updateDefaultHourlyRate(getRunner(), ctx, parsePln(rate))
  } catch (error) {
    if (error instanceof InvalidAmountError) return { rate, status: 'invalid' }
    throw error
  }
  revalidatePath('/ustawienia')
  return { rate, status: 'saved' }
}

export async function signOutAction(): Promise<void> {
  await signOut()
  redirect('/logowanie')
}
