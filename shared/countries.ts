import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js'

const names = new Intl.DisplayNames(['en'], { type: 'region' })

/**
 * Every territory with its own phone numbering plan (ISO 3166-1 alpha-2), named by the
 * platform's ICU data — no hand-maintained list to drift out of date.
 */
export const COUNTRIES = getCountries()
  .map((code) => ({ code, name: names.of(code) ?? code, callingCode: getCountryCallingCode(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))

const CODES = new Set<string>(getCountries())

export function isCountryCode(value: string): value is CountryCode {
  return CODES.has(value)
}

export function countryName(code: string) {
  return isCountryCode(code) ? (names.of(code) ?? code) : code
}
