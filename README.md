# authyTester

A small Vite + React + TypeScript sandbox for evaluating authenticator-app enrollment with a QR code and 6-digit TOTP verification.

The page generates a fresh shared secret, renders it as a Google Authenticator-compatible `otpauth://` QR code, and gives you a live local clock plus a text box for checking codes produced by your authenticator app.

> Everything runs locally in the browser tab. This is a demo/testing tool, not a production authentication backend. See [Security notes](#security-notes).

## Quick start

```bash
cd authyTester
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

## How to test

1. **Scan the QR code** with Google Authenticator, Microsoft Authenticator, Authy, 1Password, or any other TOTP-compatible app. If you cannot scan it, tap **Copy key** and paste the manual setup key into the app instead.
2. **Read the 6-digit code** shown for the `authyTester` / `demo@authytester.local` entry.
3. **Type or paste the code** into the text box under the live clock and press **Enter** or **Verify code**.

Expected feedback:

| Input | Result |
| --- | --- |
| A code matching the current 30-second window | Green "Code verified" message |
| A code from the previous or next window | Green "Code verified" message, with the matched window explained |
| A code from two or more steps away, or any wrong code | Red "That code isn't valid" message |
| Fewer than six digits | Red "Enter all 6 digits" message |

When the 30-second window rolls over, any previous result clears automatically and the neutral hint returns. The entered digits stay in the box so you can re-check them.

**Generate new enrollment** creates a new random secret and QR code, and resets the verification box. The old QR code and setup key immediately stop working on this page.

## What it does

- Generates a cryptographically random 160-bit secret, encoded as 32 Base32 characters.
- Builds an `otpauth://totp/...` URI using SHA-1, 6 digits, and a 30-second period — the defaults supported by Google Authenticator, Microsoft Authenticator, and similar apps.
- Renders the URI as a 480 × 480 PNG QR code (error correction level M) so it stays crisp enough to scan from a screen.
- Shows the manual setup key as a fallback for apps or devices that cannot scan the QR code.
- Displays a 24-hour local clock with the date, time zone, seconds, and a live countdown to the next TOTP step.
- Validates entered codes against the current time with a **±1 step (±30 second) tolerance**, to allow for small clock differences between the phone and the computer.
- Rejects non-digit input, formats pasted input (for example `123 456` becomes `123456`), and limits input to 6 digits.

Codes are checked in the browser using the same secret that generated the QR code. No secret or code is sent anywhere.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot module reload |
| `npm run build` | Type-check with TypeScript and build the production bundle into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run lint` | Run Oxlint |

## Tests

The suite has 20 tests covering:

- Secret randomness and Base32 format.
- `otpauth://` URI structure and parameters.
- Validation of current, previous, next, and out-of-window codes; wrong codes; wrong secrets; invalid input; and custom tolerance windows.
- 30-second step boundaries and countdown calculations.
- Clock formatting.
- QR rendering: the generated PNG is decoded again with `jsQR` and checked against the original enrollment URI.
- The RFC 6238 SHA-1 reference vector (`T = 59 s` → `94287082` for 8 digits).

```bash
npm test
```

## Project structure

```text
authyTester/
├─ public/
│  └─ favicon.svg
├─ src/
│  ├─ components/
│  │  ├─ EnrollCard.tsx   # QR code, setup key, new-enrollment control
│  │  ├─ Icons.tsx        # Inline SVG icons
│  │  └─ VerifyCard.tsx   # Live clock, countdown, code input, validation feedback
│  ├─ lib/
│  │  ├─ clipboard.ts     # Copy with Clipboard API and legacy fallback
│  │  ├─ otp.ts           # Secret, enrollment URI, and TOTP validation
│  │  ├─ qr.ts            # QR code PNG generator
│  │  └─ time.ts          # Local clock and countdown helpers
│  ├─ App.tsx             # Page shell and enrollment/QR state
│  ├─ App.css
│  ├─ index.css
│  └─ main.tsx
├─ tests/
│  ├─ otp.test.ts
│  ├─ qr.test.ts
│  └─ time.test.ts
├─ index.html
├─ package.json
└─ vite.config.ts
```

## How it works

- [`otpauth`](https://www.npmjs.com/package/otpauth) creates the secret, builds the enrollment URI, and computes/validates RFC 6238 TOTP codes.
- [`qrcode`](https://www.npmjs.com/package/qrcode) renders the URI to a PNG data URL entirely in the browser.
- The verification card keeps its own clock ticker (updates every 200 ms) and compares the entered code with the current TOTP step plus the previous and next steps.
- The current code itself is never displayed on the page — the point is to type the code generated by your authenticator app.

The `otpauth://` URI looks like this:

```text
otpauth://totp/authyTester:demo%40authytester.local?issuer=authyTester&secret=<BASE32>&algorithm=SHA1&digits=6&period=30
```

## Security notes

- **Local demo only.** The enrollment secret lives in page memory and is regenerated on every reload. There is no persistence, user account, server, or database.
- **Browser-side validation is not secure authentication.** Anyone with the secret can generate valid codes. A real system must store secrets securely on a server, verify codes server-side, rate-limit attempts, and reject reused codes (a TOTP code is otherwise reusable until it expires).
- **Clock accuracy matters.** TOTP depends on the phone and the computer agreeing on the time. The ±1 step tolerance helps with small drift; if codes keep failing, check that both devices have automatic time synchronization enabled.
- **The QR code and key are sensitive.** In a real enrollment flow, anyone who sees the QR code or setup key can generate valid codes. Do not share screenshots of the enrollment card.
- For production use, use a server-side OTP library with constant-time comparison, bind enrollment to an authenticated user, and add recovery/revocation flows.
