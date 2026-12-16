import { Secret, TOTP } from 'otpauth'
import { describe, expect, it } from 'vitest'
import {
  ACCOUNT,
  ISSUER,
  OTP_ALGORITHM,
  OTP_DIGITS,
  OTP_PERIOD,
  VALIDATION_WINDOW,
  createEnrollment,
  createSecret,
  groupSecret,
  totpStep,
  verifyCode,
} from '../src/lib/otp'

const FIXED_TIME = Date.UTC(2026, 11, 15, 12, 0, 7)
const TEST_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
const OTHER_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

function codeAt(secret: string, timestamp: number): string {
  return new TOTP({
    algorithm: OTP_ALGORITHM,
    digits: OTP_DIGITS,
    period: OTP_PERIOD,
    secret: Secret.fromBase32(secret),
  }).generate({ timestamp })
}

describe('secret generation', () => {
  it('creates a 160-bit Base32 secret', () => {
    const secret = createSecret()
    expect(secret).toMatch(/^[A-Z2-7]{32}$/)
  })

  it('creates a different secret each time', () => {
    const secrets = new Set(Array.from({ length: 25 }, () => createSecret()))
    expect(secrets.size).toBe(25)
  })
})

describe('createEnrollment', () => {
  it('builds a Google Authenticator-compatible otpauth URI', () => {
    const enrollment = createEnrollment(TEST_SECRET)
    const url = new URL(enrollment.uri)

    expect(enrollment.secret).toBe(TEST_SECRET)
    expect(url.protocol).toBe('otpauth:')
    expect(url.host).toBe('totp')
    expect(decodeURIComponent(url.pathname.replace(/^\//, ''))).toBe(
      `${ISSUER}:${ACCOUNT}`,
    )
    expect(url.searchParams.get('secret')).toBe(TEST_SECRET)
    expect(url.searchParams.get('issuer')).toBe(ISSUER)
    expect(url.searchParams.get('algorithm')).toBe('SHA1')
    expect(url.searchParams.get('digits')).toBe('6')
    expect(url.searchParams.get('period')).toBe('30')
  })

  it('generates a fresh secret when none is supplied', () => {
    const first = createEnrollment()
    const second = createEnrollment()

    expect(first.secret).toMatch(/^[A-Z2-7]{32}$/)
    expect(first.secret).not.toBe(second.secret)
    expect(new URL(first.uri).searchParams.get('secret')).toBe(first.secret)
    expect(new URL(second.uri).searchParams.get('secret')).toBe(second.secret)
  })
})

describe('verifyCode', () => {
  it('uses a one-step tolerance by default', () => {
    expect(VALIDATION_WINDOW).toBe(1)
  })

  it('accepts the current, previous and next time windows', () => {
    const current = codeAt(TEST_SECRET, FIXED_TIME)
    const previous = codeAt(TEST_SECRET, FIXED_TIME - OTP_PERIOD * 1000)
    const next = codeAt(TEST_SECRET, FIXED_TIME + OTP_PERIOD * 1000)

    expect(verifyCode(TEST_SECRET, current, FIXED_TIME)).toBe(0)
    expect(verifyCode(TEST_SECRET, previous, FIXED_TIME)).toBe(-1)
    expect(verifyCode(TEST_SECRET, next, FIXED_TIME)).toBe(1)
  })

  it('rejects codes outside the tolerance window', () => {
    const twoStepsAgo = codeAt(TEST_SECRET, FIXED_TIME - 2 * OTP_PERIOD * 1000)
    const twoStepsAhead = codeAt(TEST_SECRET, FIXED_TIME + 2 * OTP_PERIOD * 1000)

    expect(verifyCode(TEST_SECRET, twoStepsAgo, FIXED_TIME)).toBeNull()
    expect(verifyCode(TEST_SECRET, twoStepsAhead, FIXED_TIME)).toBeNull()
  })

  it('honours a custom tolerance window', () => {
    const twoStepsAgo = codeAt(TEST_SECRET, FIXED_TIME - 2 * OTP_PERIOD * 1000)
    const twoStepsAhead = codeAt(TEST_SECRET, FIXED_TIME + 2 * OTP_PERIOD * 1000)

    expect(verifyCode(TEST_SECRET, twoStepsAgo, FIXED_TIME, 0)).toBeNull()
    expect(verifyCode(TEST_SECRET, twoStepsAgo, FIXED_TIME, 2)).toBe(-2)
    expect(verifyCode(TEST_SECRET, twoStepsAhead, FIXED_TIME, 2)).toBe(2)
  })

  it('rejects a wrong code and codes generated from another secret', () => {
    const current = codeAt(TEST_SECRET, FIXED_TIME)
    const wrong = current === '000000' ? '000001' : '000000'

    expect(verifyCode(TEST_SECRET, wrong, FIXED_TIME)).toBeNull()
    expect(verifyCode(OTHER_SECRET, current, FIXED_TIME)).toBeNull()
  })

  it('rejects anything that is not exactly six digits', () => {
    for (const badCode of [
      '',
      '12345',
      '1234567',
      '12a456',
      '12 456',
      'abcdef',
      '123 456',
    ]) {
      expect(verifyCode(TEST_SECRET, badCode, FIXED_TIME)).toBeNull()
    }
  })

  it('ignores surrounding whitespace', () => {
    const current = codeAt(TEST_SECRET, FIXED_TIME)
    expect(verifyCode(TEST_SECRET, `  ${current}  `, FIXED_TIME)).toBe(0)
  })
})

describe('time steps', () => {
  it('maps timestamps to 30-second steps', () => {
    expect(totpStep(0)).toBe(0)
    expect(totpStep(29_999)).toBe(0)
    expect(totpStep(30_000)).toBe(1)
    expect(totpStep(59_999)).toBe(1)
    expect(totpStep(60_000)).toBe(2)
  })
})

describe('groupSecret', () => {
  it('splits a Base32 secret into readable groups', () => {
    const groups = groupSecret(TEST_SECRET)
    expect(groups).toEqual([
      'JBSW',
      'Y3DP',
      'EHPK',
      '3PXP',
      'JBSW',
      'Y3DP',
      'EHPK',
      '3PXP',
    ])
    expect(groups.join('')).toBe(TEST_SECRET)
  })

  it('keeps any trailing short group', () => {
    expect(groupSecret('ABCDE')).toEqual(['ABCD', 'E'])
  })
})

describe('standard compatibility', () => {
  it('matches the RFC 6238 SHA-1 reference vector', () => {
    // RFC 6238, Appendix B: T = 59 s, 8 digits, secret "12345678901234567890".
    const totp = new TOTP({
      secret: Secret.fromBase32('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'),
      algorithm: 'SHA1',
      digits: 8,
      period: 30,
    })

    expect(totp.generate({ timestamp: 59_000 })).toBe('94287082')
  })
})
