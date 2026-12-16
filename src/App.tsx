import { useEffect, useRef, useState } from 'react'
import './App.css'
import { EnrollCard, type CopyStatus, type QrView } from './components/EnrollCard'
import { LockIcon, ShieldCheckIcon } from './components/Icons'
import { VerifyCard } from './components/VerifyCard'
import { copyToClipboard } from './lib/clipboard'
import { createEnrollment, type Enrollment } from './lib/otp'
import { generateQrDataUrl } from './lib/qr'

interface QrState {
  uri: string
  dataUrl: string | null
  failed: boolean
}

const COPY_FEEDBACK_MS = 2200

function App() {
  const [enrollment, setEnrollment] = useState<Enrollment>(() => createEnrollment())
  const [qrState, setQrState] = useState<QrState | null>(null)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const copyTimer = useRef<number | null>(null)
  const enrollmentVersion = useRef(0)

  useEffect(() => {
    let cancelled = false
    const { uri } = enrollment

    generateQrDataUrl(uri).then(
      (dataUrl) => {
        if (!cancelled) setQrState({ uri, dataUrl, failed: false })
      },
      () => {
        if (!cancelled) setQrState({ uri, dataUrl: null, failed: true })
      },
    )

    return () => {
      cancelled = true
    }
  }, [enrollment])

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    },
    [],
  )

  // Ignore an older QR result while a newly generated one is still rendering.
  const qr: QrView | null =
    qrState?.uri === enrollment.uri
      ? { dataUrl: qrState.dataUrl, failed: qrState.failed }
      : null

  async function handleCopy() {
    const version = enrollmentVersion.current
    const copied = await copyToClipboard(enrollment.secret)

    // A new enrollment was generated while the clipboard request was pending.
    if (enrollmentVersion.current !== version) return

    setCopyStatus(copied ? 'copied' : 'failed')

    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopyStatus('idle'), COPY_FEEDBACK_MS)
  }

  function handleRegenerate() {
    enrollmentVersion.current += 1
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    setCopyStatus('idle')
    setEnrollment(createEnrollment())
  }

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="authyTester — back to top">
          <span className="brand-mark">
            <ShieldCheckIcon aria-hidden="true" />
          </span>
          <span className="brand-name">
            authy<span className="brand-accent">Tester</span>
          </span>
        </a>
        <span className="topbar-chip">
          <span className="topbar-dot" aria-hidden="true" />
          Local sandbox
        </span>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              TOTP sandbox
              <span className="eyebrow-sep" aria-hidden="true">
                /
              </span>
              RFC 6238
            </p>
            <h1 id="page-title">
              Scan to enroll.
              <br />
              Type to <em>verify.</em>
            </h1>
          </div>

          <div className="hero-aside">
            <p>
              Generate a fresh secret, pair it with{' '}
              <strong>Google Authenticator</strong>,{' '}
              <strong>Microsoft Authenticator</strong>, or any TOTP app in one
              scan, then test the 6-digit codes it produces against the live
              clock.
            </p>
          </div>
        </section>

        <section className="workspace" aria-label="OTP testing workspace">
          <EnrollCard
            enrollment={enrollment}
            qr={qr}
            copyStatus={copyStatus}
            onCopy={handleCopy}
            onRegenerate={handleRegenerate}
          />
          <VerifyCard key={enrollment.secret} secret={enrollment.secret} />
        </section>
      </main>

      <footer className="site-footer">
        <p className="footer-note">
          <LockIcon aria-hidden="true" />
          <span>
            <strong>Local-only demo.</strong> Enrollment secrets stay in this
            browser tab and reset on reload. In production, verify codes on your
            server and block reuse.
          </span>
        </p>
        <p className="footer-meta">
          <span>authyTester</span>
          <span aria-hidden="true">·</span>
          <span>Vite + React</span>
          <span aria-hidden="true">·</span>
          <span>RFC 6238</span>
        </p>
      </footer>
    </div>
  )
}

export default App
