'use client'

import { button } from './styles'

export default function ErrorPage() {
  return (
    <div role="alert">
      <h1 className="text-3xl font-bold">Coś poszło nie tak</h1>
      <p className="mt-2 mb-8 text-stone-600">
        Nie udało się połączyć z danymi. Ostatnia zmiana mogła się nie zapisać.
      </p>
      <button className={button} onClick={() => window.location.reload()}>
        Spróbuj ponownie
      </button>
    </div>
  )
}
