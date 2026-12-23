import { describe, expect, it } from 'vitest'
import { InvalidAmountError } from './errors'
import { formatPln, grosze, parsePln } from './money'

describe('parsePln', () => {
  it.each([
    ['80', 8000],
    ['80,50', 8050],
    ['80.5', 8050],
    ['1 000', 100000],
    ['1\u00a0000,00', 100000],
    ['0,07', 7],
  ])('reads %s as %i grosze', (input, expected) => {
    expect(parsePln(input)).toBe(expected)
  })

  it.each(['', 'abc', '-5', '80,505', '1e3', '8 0', '99999999999999999'])('rejects "%s"', (input) => {
    expect(() => parsePln(input)).toThrow(InvalidAmountError)
  })
})

describe('grosze', () => {
  it('rejects fractions of a grosz', () => {
    expect(() => grosze(80.5)).toThrow(InvalidAmountError)
  })
})

describe('formatPln', () => {
  it('formats in Polish', () => {
    expect(formatPln(grosze(8050))).toBe('80,50\u00a0zł')
  })
})
