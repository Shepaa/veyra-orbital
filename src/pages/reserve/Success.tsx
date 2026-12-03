import { useEffect, useRef } from 'react'
import type { ReservationCreated } from '@shared/reservation'
import { Button, ButtonLink } from '@/components/ui/Button'
import { formatDate } from '@/lib/format'

function icsDate(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

/** A calendar file for the launch — small touch, big "this is real" feeling. */
function downloadIcs(reservation: ReservationCreated) {
  const start = new Date(reservation.launchAt)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Veyra Orbital//Reservations//EN',
    'BEGIN:VEVENT',
    `UID:${reservation.reference}@veyra.space`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:Veyra Orbital — ${reservation.missionCode} launch`,
    'LOCATION:Guiana Space Centre\\, Kourou',
    `DESCRIPTION:Reservation ${reservation.reference}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    // RFC 5545: every content line ends with CRLF, including the last one.
    .map((line) => `${line}\r\n`)
    .join('')

  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), {
    href: url,
    download: `veyra-${reservation.missionCode}.ics`,
  })
  link.click()
  // Revoking synchronously can cancel the download in Safari.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Success({ reservation }: { reservation: ReservationCreated }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <div className="mx-auto max-w-2xl py-10 text-center">
      <p className="font-mono text-eyebrow text-sun uppercase">Reservation received</p>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-6 font-display text-display-xl outline-none [&_em]:text-sun [&_em]:italic"
      >
        You’re on the <em>manifest.</em>
      </h1>
      <p className="mx-auto mt-6 max-w-md text-lead text-ink-muted">
        Mission {reservation.missionCode} launches on {formatDate(reservation.launchAt)}. Your
        mission concierge will be in touch within 48 hours.
      </p>

      <div className="mx-auto mt-12 inline-flex flex-col items-center rounded-3xl border border-sun/40 bg-sun-soft px-10 py-8">
        <span className="font-mono text-eyebrow text-ink-muted uppercase">Reference</span>
        <span className="mt-3 font-mono text-3xl tracking-[0.12em] text-sun">
          {reservation.reference}
        </span>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Button variant="ghost" onClick={() => downloadIcs(reservation)}>
          Add launch to calendar
        </Button>
        <ButtonLink href="/" arrow>
          Back to Veyra
        </ButtonLink>
      </div>
    </div>
  )
}
