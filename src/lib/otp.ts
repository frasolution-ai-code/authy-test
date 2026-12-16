import { Secret, TOTP } from 'otpauth'

/** Display name shown inside the authenticator app. */
export const ISSUER = 'authyTester'
/** Demo account label shown inside the authenticator app. */
export const ACCOUNT = 'demo@authytester.local'

export const OTP_ALGORITHM = 'SHA1'
export const OTP_DIGITS = 6
export const OTP_PERIOD = 30
/** Accept the previous and next time step so small clock drift does not break a demo. */
export const VALIDATION_WINDOW = 1
const SECRET_BYTES = 20

export interface Enrollment {
  /** Base32-encoded shared secret. */
  secret: string
  /** otpauth:// URI encoded in the QR code. */
  uri: string
}

/** Creates a fresh, cryptographically random 160-bit Base32 secret. */
export function createSecret(): string {
  return new Secret({ size: SECRET_BYTES }).base32
}

/**
 * Builds a Google Authenticator-compatible enrollment.
 * The resulting URI follows the Key URI Format used by Google Authenticator,
 * Microsoft Authenticator, Authy, 1Password and other TOTP apps.
 */
export function createEnrollment(secret: string = createSecret()): Enrollment {
  const totp = new TOTP({
    issuer: ISSUER,
    label: ACCOUNT,
    algorithm: OTP_ALGORITHM,
    digits: OTP_DIGITS,
    period: OTP_PERIOD,
    secret: Secret.fromBase32(secret),
  })

  return { secret, uri: totp.toString() }
}

/** Number of whole 30-second steps between the Unix epoch and `timestamp`. */
export function totpStep(timestamp: number = Date.now()): number {
  return Math.floor(timestamp / (OTP_PERIOD * 1000))
}

/**
 * Validates a 6-digit TOTP code against the supplied secret and timestamp.
 * Returns the matched step offset (-1, 0 or +1) or `null` when invalid.
 */
export function verifyCode(
  secret: string,
  code: string,
  timestamp: number = Date.now(),
  window: number = VALIDATION_WINDOW,
): number | null {
  const token = code.trim()
  if (!new RegExp(`^\\d{${OTP_DIGITS}}$`).test(token)) return null

  const totp = new TOTP({
    algorithm: OTP_ALGORITHM,
    digits: OTP_DIGITS,
    period: OTP_PERIOD,
    secret: Secret.fromBase32(secret),
  })

  // `delta` can be 0, so compare explicitly against null.
  return totp.validate({ token, timestamp, window })
}

/** Splits a Base32 secret into readable groups, e.g. "ABCD EFGH ...". */
export function groupSecret(secret: string, size = 4): string[] {
  return secret.match(new RegExp(`.{1,${size}}`, 'g')) ?? []
}
