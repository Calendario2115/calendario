import { formatPln, getSettings } from '@korepetycje/sdk'
import { requireContext } from '@/server/context'
import { getRunner } from '@/server/runner'
import { signOutAction } from './actions'
import { RateForm } from './rate-form'

export default async function SettingsPage() {
  // First, because reading the session is what makes the page dynamic.
  const ctx = await requireContext()
  const settings = await getSettings(getRunner(), ctx)

  return (
    <>
      <h1 className="text-3xl font-bold">Ustawienia</h1>
      <p className="mt-2 text-stone-600">Ta stawka obowiązuje uczniów, którzy nie mają własnej.</p>
      <RateForm rate={formatPln(settings.defaultHourlyRate).replace(/\s*zł$/, '')} />
      <form action={signOutAction} className="mt-12 border-t border-stone-300 pt-4">
        <button className="py-3 font-medium text-stone-700 underline underline-offset-4">Wyloguj się</button>
      </form>
    </>
  )
}
