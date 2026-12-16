import { describe, expect, it } from 'vitest'
import { getClockView, getCountdown } from '../src/lib/time'

describe('getCountdown', () => {
  it('starts each 30-second step at a full period', () => {
    expect(getCountdown(0)).toEqual({
      secondsRemaining: 30,
      remainingFraction: 1,
      step: 0,
    })
    expect(getCountdown(30_000)).toEqual({
      secondsRemaining: 30,
      remainingFraction: 1,
      step: 1,
    })
  })

  it('counts down within a step', () => {
    expect(getCountdown(1_000)).toEqual({
      secondsRemaining: 29,
      remainingFraction: 29 / 30,
      step: 0,
    })
    expect(getCountdown(29_001)).toEqual({
      secondsRemaining: 1,
      remainingFraction: 999 / 30_000,
      step: 0,
    })
    expect(getCountdown(31_000)).toEqual({
      secondsRemaining: 29,
      remainingFraction: 29 / 30,
      step: 1,
    })
  })
})

describe('getClockView', () => {
  it('formats hours, minutes and seconds as 24-hour zero-padded values', () => {
    const view = getClockView(new Date(2026, 11, 15, 9, 5, 7))

    expect(view.hours).toBe('09')
    expect(view.minutes).toBe('05')
    expect(view.seconds).toBe('07')
    expect(view.dateLabel).toContain('2026')
  })

  it('uses 00 for midnight', () => {
    const view = getClockView(new Date(2026, 0, 1, 0, 0, 0))

    expect(view.hours).toBe('00')
    expect(view.minutes).toBe('00')
    expect(view.seconds).toBe('00')
  })
})
