'use server'

import { redirect } from 'next/navigation'
import { signIn } from '@/auth'

export interface SignInState {
  email: string
  error?: string
}

const ERRORS = {
  credentials: 'Nieprawidłowy e-mail lub hasło',
  unavailable: 'Logowanie chwilowo nie działa. Spróbuj ponownie za chwilę.',
}

export async function signInAction(_previous: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get('email') ?? '').trim()
  const result = await signIn(email, String(form.get('password') ?? ''))
  if (!result.ok) return { email, error: ERRORS[result.reason] }
  redirect('/ustawienia')
}
