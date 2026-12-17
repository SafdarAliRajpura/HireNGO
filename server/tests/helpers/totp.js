import { createHmac } from 'node:crypto'

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Decode(text) {
  let bits = ''
  for (const char of text.replace(/=+$/, '').toUpperCase()) {
    const value = BASE32.indexOf(char)
    if (value < 0) throw new Error(`Not base32: ${char}`)
    bits += value.toString(2).padStart(5, '0')
  }
  const bytes = []
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(Number.parseInt(bits.slice(i, i + 8), 2))
  return Buffer.from(bytes)
}

/**
 * The 6-digit code an authenticator app shows for an otpauth:// URI (RFC 6238: SHA-1,
 * 30-second steps). stepOffset picks the previous (-1) or next (1) code.
 */
export function totpCode(otpauthUri, { stepOffset = 0, now = Date.now() } = {}) {
  const params = new URL(otpauthUri).searchParams
  const key = base32Decode(params.get('secret'))
  const period = Number(params.get('period') ?? 30)
  const digits = Number(params.get('digits') ?? 6)

  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 1000 / period) + stepOffset))
  const hmac = createHmac('sha1', key).update(counter).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const value = (hmac.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits
  return String(value).padStart(digits, '0')
}
