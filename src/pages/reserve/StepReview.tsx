import { useFormContext } from 'react-hook-form'
import { CABINS, TIERS } from '@shared/catalog'
import { countryName } from '@shared/countries'
import type { Mission, ReservationInput } from '@shared/reservation'
import { formatDate } from '@/lib/format'

type Props = { mission: Mission; onEdit: (step: number) => void }

function Group({
  title,
  step,
  onEdit,
  rows,
}: {
  title: string
  step: number
  onEdit: (step: number) => void
  rows: Array<[string, string | undefined]>
}) {
  return (
    <section className="rounded-3xl border border-line p-6">
      <div className="flex items-baseline justify-between">
        <h3 className="font-mono text-eyebrow text-ink-muted uppercase">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="text-sm text-ink-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
        >
          Edit<span className="sr-only"> {title.toLowerCase()}</span>
        </button>
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-ink-faint">{label}</dt>
              <dd className="mt-0.5 break-words">{value}</dd>
            </div>
          ))}
      </dl>
    </section>
  )
}

export function StepReview({ mission, onEdit }: Props) {
  const { getValues } = useFormContext<ReservationInput>()
  const v = getValues()

  return (
    <div className="space-y-4">
      <Group
        title="Departure"
        step={0}
        onEdit={onEdit}
        rows={[
          ['Launch', formatDate(mission.launchAt)],
          ['Mission', `${mission.code} · ${TIERS[mission.tier].name}`],
        ]}
      />
      <Group
        title="Cabin"
        step={1}
        onEdit={onEdit}
        rows={[
          ['Cabin', v.cabin ? CABINS[v.cabin].name : undefined],
          ['Guests', String(v.guests)],
        ]}
      />
      <Group
        title="Lead guest"
        step={2}
        onEdit={onEdit}
        rows={[
          ['Name', `${v.firstName} ${v.lastName}`],
          ['Email', v.email],
          ['Phone', v.phone],
          ['Country', v.country ? countryName(v.country) : undefined],
          ['Date of birth', v.dateOfBirth ? formatDate(v.dateOfBirth) : undefined],
          ['Notes', v.notes || undefined],
        ]}
      />
    </div>
  )
}
