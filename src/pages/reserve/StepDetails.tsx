import { isValidPhoneNumber, parsePhoneNumber } from 'libphonenumber-js'
import type { ChangeEvent, FocusEvent } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { COUNTRIES } from '@shared/countries'
import { LIMITS, type ReservationInput } from '@shared/reservation'
import { Field, Input, inputClass } from './Field'
import { cn } from '@/lib/cn'

// Native date picker bounds mirror the 18–75 rule in the shared schema.
function isoYearsAgo(years: number, plusDays = 0) {
  const date = new Date()
  date.setUTCFullYear(date.getUTCFullYear() - years)
  date.setUTCDate(date.getUTCDate() + plusDays)
  return date.toISOString().slice(0, 10)
}

/** Digits, spaces, ( ) - and a single leading +. Everything else never reaches the field. */
function sanitizePhone(value: string) {
  return value.replace(/[^\d ()+-]/g, '').replace(/(?!^)\+/g, '')
}

/** Filters the input in place, keeping the caret where the user was typing. */
function filterPhoneInput(input: HTMLInputElement) {
  const { value, selectionStart } = input
  const clean = sanitizePhone(value)
  if (clean === value) return
  const caret = sanitizePhone(value.slice(0, selectionStart ?? value.length)).length
  input.value = clean
  input.setSelectionRange(caret, caret)
}

/** A phone field that holds nothing but a calling code ("+44 ") is still the auto-filled prefix. */
const isPrefixOnly = (value: string) => /^\+?\d{0,4}\s*$/.test(value.trim())

export function StepDetails() {
  const {
    register,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<ReservationInput>()
  const notes = useWatch({ control, name: 'notes' }) ?? ''
  const country = useWatch({ control, name: 'country' })

  const phone = register('phone')

  // Text fields show what will actually be saved: no stray spaces from autofill or paste.
  const registerTidy = (name: 'firstName' | 'lastName' | 'email') => {
    const field = register(name)
    return {
      ...field,
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        const tidy = event.target.value.trim().replace(/\s+/g, ' ')
        if (tidy !== event.target.value) {
          event.target.value = tidy
          void field.onChange(event)
        }
        return field.onBlur(event)
      },
    }
  }
  const countryField = register('country')

  // Choosing a country pre-fills its calling code, unless a number is already there.
  const onCountryChange = (event: ChangeEvent<HTMLSelectElement>) => {
    void countryField.onChange(event)
    const selected = COUNTRIES.find((c) => c.code === event.target.value)
    if (selected && isPrefixOnly(getValues('phone'))) {
      setValue('phone', `+${selected.callingCode} `)
    }
  }
  const onPhoneChange = (event: ChangeEvent<HTMLInputElement>) => {
    filterPhoneInput(event.target)
    void phone.onChange(event)
  }
  // Once the number is valid, show it in its standard international format.
  const onPhoneBlur = (event: FocusEvent<HTMLInputElement>) => {
    const value = event.target.value.trim()
    if (isValidPhoneNumber(value)) {
      event.target.value = parsePhoneNumber(value).formatInternational()
      void phone.onChange(event)
    }
    void phone.onBlur(event)
  }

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
        {(a11y) => (
          <Input
            autoComplete="given-name"
            autoCapitalize="words"
            spellCheck={false}
            maxLength={LIMITS.name}
            {...a11y}
            {...registerTidy('firstName')}
          />
        )}
      </Field>
      <Field label="Last name" error={errors.lastName?.message}>
        {(a11y) => (
          <Input
            autoComplete="family-name"
            autoCapitalize="words"
            spellCheck={false}
            maxLength={LIMITS.name}
            {...a11y}
            {...registerTidy('lastName')}
          />
        )}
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
            autoCapitalize="none"
            spellCheck={false}
            maxLength={LIMITS.email}
            {...a11y}
            {...registerTidy('email')}
          />
        )}
      </Field>
      <Field label="Country of residence" error={errors.country?.message}>
        {(a11y) => (
          <div className="relative">
            <select
              autoComplete="country"
              className={cn(
                inputClass,
                'appearance-none pr-12 [color-scheme:dark]',
                !country && 'text-ink-faint',
              )}
              {...a11y}
              {...countryField}
              onChange={onCountryChange}
            >
              <option value="" disabled>
                Select your country
              </option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code} className="text-ink">
                  {c.name}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 12 12"
              className="pointer-events-none absolute top-1/2 right-5 size-3 -translate-y-1/2 text-ink-muted"
            >
              <path d="M2 4.5 6 8.5l4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
        )}
      </Field>
      <Field
        label="Phone"
        error={errors.phone?.message}
        hint="With country code — we’ll add it when you pick a country."
      >
        {(a11y) => (
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+44 20 7946 0958"
            maxLength={LIMITS.phone}
            {...a11y}
            {...phone}
            onChange={onPhoneChange}
            onBlur={onPhoneBlur}
          />
        )}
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
            // Oldest allowed: the day after someone turns 76.
            min={isoYearsAgo(76, 1)}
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
        hint={
          notes.length > 0 && (
            <span className="tabular-nums">
              {notes.length} / {LIMITS.notes}
            </span>
          )
        }
        className="sm:col-span-2"
      >
        {(a11y) => (
          <textarea
            rows={4}
            maxLength={LIMITS.notes}
            className={cn(inputClass, 'h-auto py-3')}
            {...a11y}
            {...register('notes')}
          />
        )}
      </Field>
    </div>
  )
}
