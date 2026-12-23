import { redirect } from 'next/navigation'
import { getCurrentUserId } from '@/auth'
import { SignInForm } from './sign-in-form'

export default async function SignInPage() {
  if (await getCurrentUserId()) redirect('/ustawienia')

  return (
    <>
      <h1 className="text-3xl font-bold">Korepetycje</h1>
      <p className="mt-2 text-stone-600">Zaloguj się, żeby zobaczyć swoje dane.</p>
      <SignInForm />
    </>
  )
}
