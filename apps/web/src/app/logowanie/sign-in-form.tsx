'use client'

import { useActionState } from 'react'
import { button, field } from '../styles'
import { signInAction } from './actions'

export function SignInForm() {
  const [state, action, pending] = useActionState(signInAction, { email: '' })

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block font-medium">
        E-mail
        <input
          className={field}
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
        />
      </label>
      <label className="block font-medium">
        Hasło
        <input className={field} name="password" type="password" autoComplete="current-password" required />
      </label>
      <p role="alert" className="text-red-800 empty:hidden">
        {state.error}
      </p>
      <button className={button} disabled={pending}>
        {pending ? 'Logowanie…' : 'Zaloguj się'}
      </button>
    </form>
  )
}
