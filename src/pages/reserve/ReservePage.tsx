import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { TIER_IDS, type TierId } from '@shared/catalog'
import { reservationSchema, type Reservation, type ReservationInput } from '@shared/reservation'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Wordmark } from '@/components/Wordmark'
import { useMissions } from '@/lib/api'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { STEPS, stepOfFields } from './steps'
import { StepCabin } from './StepCabin'
import { StepDeparture } from './StepDeparture'
import { StepDetails } from './StepDetails'
import { StepReview } from './StepReview'
import { Success } from './Success'
import { Summary } from './Summary'
import { useSubmitReservation } from './useSubmitReservation'

const headings = [
  'When would you like to go?',
  'Where will you sleep?',
  'Who’s flying?',
  'Everything look right?',
]

function initialTier(): TierId | 'all' {
  const tier = new URLSearchParams(window.location.search).get('tier')
  return TIER_IDS.find((id) => id === tier) ?? 'all'
}

function Stepper({ current, onSelect }: { current: number; onSelect: (step: number) => void }) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Reservation steps">
      {STEPS.map((step, i) => {
        const done = i < current
        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onSelect(i)}
              aria-current={i === current ? 'step' : undefined}
              className="group w-full space-y-3 text-left disabled:cursor-default"
            >
              <span className="block h-px overflow-hidden bg-ink/15">
                <span
                  className={cn(
                    'block h-full origin-left bg-sun transition-transform duration-700 ease-orbit',
                    i <= current ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
              <span
                className={cn(
                  // Visually hidden on phones, but still the button's accessible name.
                  'sr-only font-mono text-[0.625rem] tracking-[0.16em] uppercase sm:not-sr-only sm:block',
                  i === current ? 'text-ink' : 'text-ink-faint',
                  done && 'group-hover:text-ink',
                )}
              >
                {String(i + 1).padStart(2, '0')} {step.title}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** Next action after a failed submit, based on the API's error code. */
function recovery(code: string): { label: string; step: number } | null {
  if (code === 'not_enough_seats' || code === 'mission_departed' || code === 'mission_not_found')
    return { label: 'Choose another departure', step: 0 }
  if (code === 'cabin_unavailable') return { label: 'Choose another cabin', step: 1 }
  if (code === 'already_reserved') return { label: 'Choose another departure', step: 0 }
  return null
}

export default function ReservePage() {
  const [step, setStep] = useState(0)
  const [tier, setTier] = useState(initialTier)
  const missions = useMissions()
  const { state: submission, submit, reset } = useSubmitReservation()
  useDocumentTitle(submission.status === 'success' ? 'Seat reserved' : 'Reserve a seat')
  const heading = useRef<HTMLHeadingElement>(null)
  const isFirstRender = useRef(true)

  const form = useForm<ReservationInput, unknown, Reservation>({
    resolver: zodResolver(reservationSchema),
    mode: 'onTouched',
    defaultValues: {
      missionId: '',
      guests: '1',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      country: '',
      dateOfBirth: '',
      notes: '',
      fax: '',
    },
  })

  const missionId = useWatch({ control: form.control, name: 'missionId' })
  const mission =
    missions.status === 'success' ? missions.missions.find((m) => m.id === missionId) : undefined

  // A departure that sold out, left the manifest (after a reload) or is hidden by the tier
  // filter can't stay selected — otherwise Continue would carry an invisible choice forward.
  const staleMission =
    missions.status === 'success' &&
    missionId !== '' &&
    (!mission || mission.seatsLeft === 0 || (tier !== 'all' && mission.tier !== tier))
  useEffect(() => {
    if (staleMission) form.resetField('missionId')
  }, [staleMission, form])

  // A cabin that's taken on the newly chosen departure can't stay selected.
  useEffect(() => {
    const cabin = form.getValues('cabin')
    if (mission && cabin && mission.soldOutCabins.includes(cabin)) form.resetField('cabin')
  }, [mission, form])

  // Move focus to the step heading so screen readers announce the new step.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const goTo = (next: number) => {
    reset()
    setStep(next)
  }

  const next = async () => {
    const valid = await form.trigger(STEPS[step].fields, { shouldFocus: true })
    if (valid) goTo(step + 1)
  }

  const onSubmit = form.handleSubmit(
    async (values) => {
      const result = await submit(values)
      if (result.ok) return
      const { error } = result
      if (error.fields) {
        for (const [name, messages] of Object.entries(error.fields)) {
          form.setError(name as keyof ReservationInput, { message: messages[0] })
        }
        setStep(stepOfFields(Object.keys(error.fields)))
      }
      // Availability changed under us — refresh it so the earlier steps show the truth.
      if (recovery(error.code)) missions.reload()
    },
    // Safety net: an invalid field on an earlier step must never fail silently on this one.
    (errors) => setStep(stepOfFields(Object.keys(errors))),
  )

  // Only the last step books; on earlier steps a submit (Continue, or Enter in a field) moves on.
  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (step === STEPS.length - 1) return onSubmit(event)
    event.preventDefault()
    void next()
  }

  if (submission.status === 'success') {
    return (
      <Shell>
        <Success reservation={submission.reservation} />
      </Shell>
    )
  }

  const submitting = submission.status === 'submitting'
  const failure = submission.status === 'error' ? submission.error : null
  const fix = failure && recovery(failure.code)

  return (
    <Shell>
      <MotionConfig reducedMotion="user">
        <FormProvider {...form}>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Stepper current={step} onSelect={goTo} />

              <p className="mt-12 font-mono text-eyebrow text-ink-muted uppercase">
                Reserve a seat · Step {step + 1} of {STEPS.length}
              </p>
              <h1
                ref={heading}
                tabIndex={-1}
                className="mt-4 font-display text-display-lg outline-none"
              >
                {headings[step]}
              </h1>

              <form noValidate onSubmit={onFormSubmit} className="mt-10">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {step === 0 && (
                      <StepDeparture missions={missions} tier={tier} onTierChange={setTier} />
                    )}
                    {(step === 1 || step === 3) && !mission && (
                      <DepartureGone onChoose={() => goTo(0)} />
                    )}
                    {step === 1 && mission && <StepCabin mission={mission} />}
                    {step === 2 && <StepDetails />}
                    {step === 3 && mission && <StepReview mission={mission} onEdit={goTo} />}
                  </motion.div>
                </AnimatePresence>

                {failure && (
                  <div
                    role="alert"
                    className="mt-8 flex flex-col gap-4 rounded-3xl border border-danger/40 bg-danger/5 p-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p>{failure.message}</p>
                    {fix ? (
                      <Button variant="ghost" onClick={() => goTo(fix.step)}>
                        {fix.label}
                      </Button>
                    ) : (
                      // Retrying only helps with transient failures, not with business-rule 409s.
                      (failure.status === 0 || failure.status === 429 || failure.status >= 500) && (
                        <Button variant="ghost" type="submit">
                          Try again
                        </Button>
                      )
                    )}
                  </div>
                )}

                <div className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-8">
                  {step > 0 ? (
                    <Button variant="ghost" onClick={() => goTo(step - 1)} disabled={submitting}>
                      Back
                    </Button>
                  ) : (
                    <span />
                  )}
                  {/*
                    Both are submit buttons, so Enter works on every step and onFormSubmit decides
                    between "next step" and "book". (When Continue was type="button", React reused
                    the element and flipped it to "submit" mid-click — the browser then finished
                    that click as a submission and booked straight from step 3.) Distinct keys
                    keep the two elements separate anyway.
                  */}
                  {step < STEPS.length - 1 ? (
                    <Button
                      key="continue"
                      type="submit"
                      arrow
                      disabled={step === 0 && missions.status !== 'success'}
                    >
                      Continue
                    </Button>
                  ) : (
                    <Button
                      key="confirm"
                      type="submit"
                      disabled={submitting}
                      aria-busy={submitting}
                    >
                      {submitting && (
                        <span
                          aria-hidden="true"
                          className="size-4 animate-spin rounded-full border-2 border-void/30 border-t-void"
                        />
                      )}
                      {submitting ? 'Reserving your seat…' : 'Confirm reservation'}
                    </Button>
                  )}
                </div>
              </form>
            </div>

            <div className="lg:col-span-4 lg:col-start-9">
              <div className="lg:sticky lg:top-8">
                <Summary mission={mission} />
              </div>
            </div>
          </div>
        </FormProvider>
      </MotionConfig>
    </Shell>
  )
}

function DepartureGone({ onChoose }: { onChoose: () => void }) {
  return (
    <div className="space-y-4 rounded-3xl border border-line p-6">
      <p>That departure is no longer available — it may have just sold out.</p>
      <Button variant="ghost" onClick={onChoose}>
        Choose another departure
      </Button>
    </div>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header>
        <Container className="flex h-20 items-center justify-between md:h-24">
          <a href="/">
            <Wordmark />
            <span className="sr-only">, home</span>
          </a>
          <a
            href="/#missions"
            className="font-mono text-[0.6875rem] tracking-[0.16em] text-ink-muted uppercase transition-colors hover:text-ink"
          >
            Close<span className="sr-only"> and return to the site</span>
          </a>
        </Container>
      </header>
      <main>
        <Container className="pt-6 pb-24 md:pt-10">{children}</Container>
      </main>
    </div>
  )
}
