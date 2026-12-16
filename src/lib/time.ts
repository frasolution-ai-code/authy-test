import { OTP_PERIOD } from './otp'

export interface ClockView {
  hours: string
  minutes: string
  seconds: string
  dateLabel: string
  timeZone: string
  zoneAbbr: string
}

export interface Countdown {
  /** Whole seconds until the current TOTP step ends (1–30). */
  secondsRemaining: number
  /** Fraction of the current step still remaining (0–1). */
  remainingFraction: number
  /** Current TOTP step counter. */
  step: number
}

const pad = (value: number) => value.toString().padStart(2, '0')

/** Formats a date for the local-time clock without relying on locale-specific hour formats. */
export function getClockView(date: Date): ClockView {
  let timeZone = 'Local time'
  let zoneAbbr = ''

  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || timeZone
    zoneAbbr =
      new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
        .formatToParts(date)
        .find((part) => part.type === 'timeZoneName')?.value ?? ''
  } catch {
    // Intl is available in all supported browsers; keep sensible fallbacks regardless.
  }

  return {
    hours: pad(date.getHours()),
    minutes: pad(date.getMinutes()),
    seconds: pad(date.getSeconds()),
    dateLabel: new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date),
    timeZone,
    zoneAbbr,
  }
}

/** Calculates the live TOTP countdown for a millisecond timestamp. */
export function getCountdown(timestamp: number): Countdown {
  const periodMs = OTP_PERIOD * 1000
  const elapsed = ((timestamp % periodMs) + periodMs) % periodMs
  const remainingMs = periodMs - elapsed

  return {
    secondsRemaining: Math.max(1, Math.ceil(remainingMs / 1000)),
    remainingFraction: remainingMs / periodMs,
    step: Math.floor(timestamp / periodMs),
  }
}
