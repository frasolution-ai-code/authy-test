import * as QRCode from 'qrcode'

/**
 * Renders an otpauth:// URI as a high-resolution PNG data URL.
 * 480px keeps the modules crisp when the QR code is scaled for phones to scan.
 */
export function generateQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 480,
    color: {
      dark: '#10201aff',
      light: '#ffffffff',
    },
  })
}
