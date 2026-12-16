import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { describe, expect, it } from 'vitest'
import { createEnrollment } from '../src/lib/otp'
import { generateQrDataUrl } from '../src/lib/qr'

const TEST_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'

describe('generateQrDataUrl', () => {
  it('renders a QR code that decodes back to the enrollment URI', async () => {
    const { uri } = createEnrollment(TEST_SECRET)
    const dataUrl = await generateQrDataUrl(uri)

    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true)

    const png = PNG.sync.read(Buffer.from(dataUrl.split(',')[1], 'base64'))
    expect(png.width).toBe(480)
    expect(png.height).toBe(480)

    const pixels = new Uint8ClampedArray(
      png.data.buffer,
      png.data.byteOffset,
      png.data.byteLength,
    )
    const decoded = jsQR(pixels, png.width, png.height)

    expect(decoded).not.toBeNull()
    expect(decoded?.data).toBe(uri)
  })
})
