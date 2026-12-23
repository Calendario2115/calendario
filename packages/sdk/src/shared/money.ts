import { InvalidAmountError } from './errors'

/** Amount in grosze (1/100 PLN). Always an integer. */
export type Grosze = number & { readonly __brand: 'Grosze' }

export function grosze(value: number): Grosze {
  if (!Number.isSafeInteger(value)) throw new InvalidAmountError()
  return value as Grosze
}

const PLN_INPUT = /^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,](\d{1,2}))?$/

/** Reads an amount typed by a person, e.g. "80", "80,50" or "1 000". */
export function parsePln(input: string): Grosze {
  const match = PLN_INPUT.exec(input.trim())
  if (!match) throw new InvalidAmountError()
  const [, whole = '', fraction = ''] = match
  // Joining digits avoids floating point arithmetic.
  return grosze(Number(whole.replace(/\D/g, '') + fraction.padEnd(2, '0')))
}

const currency = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' })

export function formatPln(amount: Grosze): string {
  return currency.format(amount / 100)
}
