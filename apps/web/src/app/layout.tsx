import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'Korepetycje',
  description: 'Kalendarz i rozliczenia korepetytora',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl">
      <body className="min-h-dvh bg-stone-50 text-stone-900 antialiased">
        <main className="mx-auto w-full max-w-md px-5 py-10">{children}</main>
      </body>
    </html>
  )
}
