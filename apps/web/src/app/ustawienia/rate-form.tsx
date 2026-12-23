'use client'

import { useActionState } from 'react'
import { button, field } from '../styles'
import { saveRateAction } from './actions'

export function RateForm({ rate }: { rate: string }) {
  const [state, action, pending] = useActionState(saveRateAction, { rate })
  const invalid = state.status === 'invalid'

  return (
    <form action={action} className="mt-8">
      <label className="block font-medium">
        Domyślna stawka (zł/h)
        <input
          className={field}
          name="rate"
          inputMode="decimal"
          autoComplete="off"
          required
          defaultValue={state.rate}
          aria-invalid={invalid}
          aria-describedby="rate-status"
        />
      </label>
      <p id="rate-status" role="status" className={`mt-2 min-h-6 ${invalid ? 'text-red-800' : 'text-teal-800'}`}>
        {!pending && invalid && 'Podaj kwotę, np. 80 lub 80,50'}
        {!pending && state.status === 'saved' && 'Zapisano'}
      </p>
      <button className={`${button} mt-3`} disabled={pending}>
        {pending ? 'Zapisywanie…' : 'Zapisz'}
      </button>
    </form>
  )
}
