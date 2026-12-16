import {
  ACCOUNT,
  ISSUER,
  OTP_ALGORITHM,
  OTP_DIGITS,
  OTP_PERIOD,
  groupSecret,
  type Enrollment,
} from '../lib/otp'
import { CheckIcon, CopyIcon, RefreshIcon } from './Icons'

export type CopyStatus = 'idle' | 'copied' | 'failed'

export interface QrView {
  dataUrl: string | null
  failed: boolean
}

interface EnrollCardProps {
  enrollment: Enrollment
  /** `null` while the QR image for this enrollment is still being generated. */
  qr: QrView | null
  copyStatus: CopyStatus
  onCopy: () => void
  onRegenerate: () => void
}

const COPY_LABELS: Record<CopyStatus, string> = {
  idle: 'Copy key',
  copied: 'Copied!',
  failed: 'Try again',
}

const COPY_ANNOUNCEMENTS: Record<CopyStatus, string> = {
  idle: '',
  copied: 'Setup key copied to clipboard.',
  failed: 'Could not copy the setup key. Please select it and copy it manually.',
}

const ALGORITHM_LABEL = OTP_ALGORITHM === 'SHA1' ? 'SHA-1' : OTP_ALGORITHM

export function EnrollCard({
  enrollment,
  qr,
  copyStatus,
  onCopy,
  onRegenerate,
}: EnrollCardProps) {
  const groups = groupSecret(enrollment.secret)
  const isLoading = qr === null
  const hasFailed = qr?.failed === true || (qr !== null && qr.dataUrl === null)

  return (
    <section className="card enroll-card" aria-labelledby="enroll-title">
      <header className="card-head">
        <span className="step-chip" aria-hidden="true">
          01
        </span>
        <div className="card-heading">
          <h2 id="enroll-title">Enroll an authenticator</h2>
          <p>
            Scan this QR code with Google Authenticator, Microsoft Authenticator,
            or any other TOTP app.
          </p>
        </div>
      </header>

      <div className="qr-zone">
        <div className="qr-wrap">
          <div
            className="qr-frame"
            aria-busy={isLoading}
            role={isLoading ? 'status' : undefined}
            aria-label={isLoading ? 'Generating QR code' : undefined}
          >
            {isLoading ? (
              <div className="qr-placeholder">
                <span className="spinner" aria-hidden="true" />
                <span>Generating QR…</span>
              </div>
            ) : hasFailed ? (
              <div className="qr-placeholder qr-placeholder-error" role="alert">
                <span>QR unavailable</span>
                <small>Use the manual setup key below instead.</small>
              </div>
            ) : (
              <img
                className="qr-image"
                src={qr.dataUrl ?? undefined}
                width={480}
                height={480}
                alt={`QR code to add ${ACCOUNT} under ${ISSUER} to an authenticator app`}
                draggable={false}
              />
            )}
          </div>
        </div>

        <div className="enroll-identity">
          <span className="identity-issuer">{ISSUER}</span>
          <span className="identity-separator" aria-hidden="true" />
          <span className="identity-account">{ACCOUNT}</span>
        </div>

        <ul className="spec-list" aria-label="Token settings">
          <li>{ALGORITHM_LABEL}</li>
          <li>{OTP_DIGITS} digits</li>
          <li>{OTP_PERIOD} s period</li>
        </ul>
      </div>

      <div className="secret-box">
        <div className="secret-top">
          <span className="field-label" id="secret-label">
            Manual setup key
          </span>
          <button
            type="button"
            className={`copy-btn${copyStatus === 'copied' ? ' is-copied' : ''}`}
            onClick={onCopy}
          >
            {copyStatus === 'copied' ? (
              <CheckIcon aria-hidden="true" />
            ) : (
              <CopyIcon aria-hidden="true" />
            )}
            <span>{COPY_LABELS[copyStatus]}</span>
          </button>
        </div>
        <div className="secret-groups" aria-labelledby="secret-label">
          {groups.map((group, index) => (
            <code key={`${group}-${index}`}>{group}</code>
          ))}
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {COPY_ANNOUNCEMENTS[copyStatus]}
        </span>
      </div>

      <p className="secret-help">
        Prefer typing? Choose “Enter setup key” in your app and paste this key.
      </p>

      <button
        type="button"
        className="btn btn-secondary enroll-refresh"
        onClick={onRegenerate}
      >
        <RefreshIcon aria-hidden="true" />
        Generate new enrollment
      </button>

      <p className="card-note">
        A new enrollment replaces this QR code and setup key right away.
      </p>
    </section>
  )
}
