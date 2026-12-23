import { redirect } from 'next/navigation'

/** Settings are the only screen until the calendar exists. */
export default function HomePage() {
  redirect('/ustawienia')
}
