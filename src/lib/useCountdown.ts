import { useEffect, useState } from 'react'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function split(ms: number) {
  const left = Math.max(0, ms)
  return {
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: Math.floor((left % HOUR) / MINUTE),
  }
}

/**
 * Time left until `target`, ticking once a minute (aligned to the minute boundary).
 * Stops ticking once the target has passed and reports `done`.
 */
export function useCountdown(target: string) {
  const targetMs = new Date(target).getTime()
  const [now, setNow] = useState(() => Date.now())

  const done = now >= targetMs

  useEffect(() => {
    if (done) return
    let interval: number | undefined
    const timeout = window.setTimeout(
      () => {
        setNow(Date.now())
        interval = window.setInterval(() => setNow(Date.now()), MINUTE)
      },
      MINUTE - (Date.now() % MINUTE),
    )
    return () => {
      window.clearTimeout(timeout)
      window.clearInterval(interval)
    }
  }, [done])

  return { ...split(targetMs - now), done }
}
