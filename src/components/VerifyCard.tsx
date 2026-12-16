import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  OTP_DIGITS,
  OTP_PERIOD,
  totpStep,
  verifyCode,
} from '../lib/otp'
import { getClockView, getCountdown } from '../lib/time'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  InfoIcon,
} from './Icons'

interface VerifyCardProps {
  secret: string
}

type VerifyResult =
  | { kind: 'idle' }
  | { kind: 'success'; title: string; detail: string; step: number }
  | { kind: 'error'; title: string; detail: string; step: number }

const IDLE_RESULT: VerifyResult = { kind: 'idle' }

const FEEDBACK_ICONS: Record<VerifyResult['kind'], ReactNode> = {
  idle: <InfoIcon aria-hidden="true" />,
  success: <CheckCircleIcon aria-hidden="true" />,
  error: <AlertCircleIcon aria-hidden="true" />,
}

const URGENT_THRESHOLD_SECONDS = 5

function describeWindow(delta: number): string {
  if (delta === 0) {
    return 'Matches the current 30-second window. Your authenticator is in sync with this clock.'
  }
  if (delta === -1) {
    return 'Accepted from the previous 30-second window. The ±1 step tolerance covers small clock differences.'
  }
  if (delta === 1) {
    return 'Accepted from the next 30-second window. Your device clock may be running slightly ahead.'
  }
  return 'Accepted within the ±1 step tolerance window.'
}

export function VerifyCard({ secret }: VerifyCardProps) {
  const [now, setNow] = useState(() => Date.now())
  const [code, setCode] = useState('')
  const [result, setResult] = useState<VerifyResult>(IDLE_RESULT)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(intervalId)
  }, [])

  const clock = getClockView(new Date(now))
  const countdown = getCountdown(now)
  const isUrgent = countdown.secondsRemaining <= URGENT_THRESHOLD_SECONDS

  // Results belong to the time step in which they were produced. Once the code
  // rotates, fall back to the neutral hint so a stale "verified" state is never shown.
  const visibleResult: VerifyResult =
    result.kind !== 'idle' && result.step !== countdown.step ? IDLE_RESULT : result
  const variant = visibleResult.kind

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const digitsOnly = event.target.value.replace(/\D/g, '').slice(0, OTP_DIGITS)
    setCode(digitsOnly)
    if (result.kind !== 'idle') setResult(IDLE_RESULT)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const timestamp = Date.now()
    const currentStep = totpStep(timestamp)
    setNow(timestamp)

    if (code.length !== OTP_DIGITS) {
      setResult({
        kind: 'error',
        title: `Enter all ${OTP_DIGITS} digits`,
        detail: `Codes are exactly ${OTP_DIGITS} digits long. Type or paste the code shown in your authenticator app.`,
        step: currentStep,
      })
      inputRef.current?.focus()
      return
    }

    const delta = verifyCode(secret, code, timestamp)

    if (delta === null) {
      setResult({
        kind: 'error',
        title: 'That code isn’t valid',
        detail:
          'Check your authenticator and try the newest 6-digit code before the timer runs out.',
        step: currentStep,
      })
      inputRef.current?.focus()
      inputRef.current?.select()
      return
    }

    setResult({
      kind: 'success',
      title: 'Code verified',
      detail: describeWindow(delta),
      step: currentStep,
    })
  }

  return (
    <section className="card verify-card" aria-labelledby="verify-title">
      <header className="card-head">
        <span className="step-chip" aria-hidden="true">
          02
        </span>
        <div className="card-heading">
          <h2 id="verify-title">Verify a code</h2>
          <p>
            Read the current code from your authenticator app and enter it below
            before the countdown runs out.
          </p>
        </div>
      </header>

      <div className="verify-stack">
        <div className="clock-panel">
          <div className="clock-head">
            <span className="clock-label">
              <span className="live-dot" aria-hidden="true" />
              Local time
            </span>
            <span className="clock-zone" title={clock.timeZone}>
              {clock.timeZone}
              {clock.zoneAbbr ? (
                <span className="clock-zone-abbr"> · {clock.zoneAbbr}</span>
              ) : null}
            </span>
          </div>

          <div
            className="clock-digits"
            role="timer"
            aria-label={`Current local time ${clock.hours}:${clock.minutes}:${clock.seconds}`}
          >
            <span>{clock.hours}</span>
            <span className="clock-colon" aria-hidden="true">
              :
            </span>
            <span>{clock.minutes}</span>
            <span className="clock-colon" aria-hidden="true">
              :
            </span>
            <span className={`clock-seconds${isUrgent ? ' is-urgent' : ''}`}>
              {clock.seconds}
            </span>
          </div>

          <p className="clock-date">{clock.dateLabel}</p>

          <div className={`countdown${isUrgent ? ' is-urgent' : ''}`}>
            <div className="countdown-row">
              <span>Next code in</span>
              <span className="countdown-value">
                <strong>{countdown.secondsRemaining}</strong>
                <span>sec</span>
              </span>
            </div>
            <div
              className="countdown-track"
              role="progressbar"
              aria-label="Time remaining for the current code"
              aria-valuemin={0}
              aria-valuemax={OTP_PERIOD}
              aria-valuenow={countdown.secondsRemaining}
              aria-valuetext={`${countdown.secondsRemaining} seconds remaining`}
            >
              <span
                className="countdown-fill"
                style={{ transform: `scaleX(${countdown.remainingFraction})` }}
              />
            </div>
          </div>
        </div>

        <form className="code-form" onSubmit={handleSubmit} noValidate>
          <div className="field-head">
            <label className="field-label" htmlFor="otp-code">
              {OTP_DIGITS}-digit code from your app
            </label>
            <span className="field-meta">One-time password</span>
          </div>

          <div className="input-row">
            <input
              ref={inputRef}
              id="otp-code"
              name="otp"
              className={`code-input is-${variant}`}
              type="text"
              value={code}
              onChange={handleChange}
              placeholder="000000"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-invalid={variant === 'error'}
              aria-describedby="otp-feedback"
            />
            <button type="submit" className="btn btn-primary verify-btn">
              <span>Verify code</span>
              <ArrowRightIcon aria-hidden="true" />
            </button>
          </div>

          <div
            id="otp-feedback"
            className={`feedback feedback-${variant}`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="feedback-icon">{FEEDBACK_ICONS[variant]}</span>
            <div className="feedback-copy">
              {visibleResult.kind === 'idle' ? (
                <p>
                  <strong>Tip:</strong> Codes rotate every {OTP_PERIOD} seconds.
                  A ±1 step tolerance covers small clock differences.
                </p>
              ) : (
                <>
                  <strong>{visibleResult.title}</strong>
                  <p>{visibleResult.detail}</p>
                </>
              )}
            </div>
          </div>
        </form>

        <div className="window-guide" role="group" aria-label="Accepted time windows">
          <span className="window-guide-title">Accepted windows</span>
          <div className="window-pills">
            <span className="window-pill">−1 step</span>
            <span className="window-pill is-current">
              <span className="window-pill-dot" aria-hidden="true" />
              Now
            </span>
            <span className="window-pill">+1 step</span>
          </div>
          <span className="window-guide-note">±30 s grace for clock drift</span>
        </div>
      </div>
    </section>
  )
}
