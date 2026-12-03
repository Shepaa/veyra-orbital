const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
})

/** $1,850,000 */
export const formatUsd = (value: number) => usd.format(value)

/** $1.85M */
export const formatUsdCompact = (value: number) => usdCompact.format(value)

const dateLong = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const dateShort = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/** 14 March 2031 — launch dates are fixed in UTC, not the visitor's timezone. */
export const formatDate = (iso: string) => dateLong.format(new Date(iso))

/** 14 Mar */
export const formatDateShort = (iso: string) => dateShort.format(new Date(iso))
