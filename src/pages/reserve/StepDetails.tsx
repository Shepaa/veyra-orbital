import { useFormContext } from 'react-hook-form'
import type { ReservationInput } from '@shared/reservation'
import { Field, Input, inputClass } from './Field'
import { cn } from '@/lib/cn'

// Native date picker bounds mirror the 18–75 rule in the shared schema.
function isoYearsAgo(years: number) {
  const date = new Date()
  date.setUTCFullYear(date.getUTCFullYear() - years)
  return date.toISOString().slice(0, 10)
}

export function StepDetails() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ReservationInput>()

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {/*
        Honeypot. Off-screen rather than display:none (some bots skip hidden inputs), out of the
        tab order, and hidden from assistive tech. People never fill it; the API rejects it if set.
      */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Fax (leave empty)
          <input type="text" tabIndex={-1} autoComplete="off" {...register('fax')} />
        </label>
      </div>
      <Field label="First name" error={errors.firstName?.message}>
        {(a11y) => <Input autoComplete="given-name" {...a11y} {...register('firstName')} />}
      </Field>
      <Field label="Last name" error={errors.lastName?.message}>
        {(a11y) => <Input autoComplete="family-name" {...a11y} {...register('lastName')} />}
      </Field>
      <Field
        label="Email"
        error={errors.email?.message}
        hint="Your mission concierge will write to you here."
        className="sm:col-span-2"
      >
        {(a11y) => (
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            {...a11y}
            {...register('email')}
          />
        )}
      </Field>
      <Field label="Phone" error={errors.phone?.message} hint="Include your country code.">
        {(a11y) => (
          <Input
            type="tel"
            autoComplete="tel"
            placeholder="+44 20 7946 0958"
            {...a11y}
            {...register('phone')}
          />
        )}
      </Field>
      <Field label="Country of residence" error={errors.country?.message}>
        {(a11y) => <Input autoComplete="country-name" {...a11y} {...register('country')} />}
      </Field>
      <Field
        label="Date of birth"
        error={errors.dateOfBirth?.message}
        hint="Guests must be 18–75 on the day of booking."
      >
        {(a11y) => (
          <Input
            type="date"
            autoComplete="bday"
            min={isoYearsAgo(76)}
            max={isoYearsAgo(18)}
            className="[color-scheme:dark]"
            {...a11y}
            {...register('dateOfBirth')}
          />
        )}
      </Field>
      <Field
        label="Anything we should know? (optional)"
        error={errors.notes?.message}
        className="sm:col-span-2"
      >
        {(a11y) => (
          <textarea
            rows={4}
            className={cn(inputClass, 'h-auto py-3')}
            {...a11y}
            {...register('notes')}
          />
        )}
      </Field>
    </div>
  )
}
