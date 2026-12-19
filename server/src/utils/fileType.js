// The real type of an uploaded file, read from its first bytes rather than its name or the type
// the browser claims.

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const SIGNATURES = [
  ['application/pdf', (bytes) => bytes.subarray(0, 5).toString('latin1') === '%PDF-'],
  ['image/png', (bytes) => bytes.subarray(0, 8).equals(PNG)],
  ['image/jpeg', (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff],
  [
    'image/webp',
    (bytes) => bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP',
  ],
]

export const EXTENSIONS = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

/** 'application/pdf', 'image/png', 'image/jpeg', 'image/webp', or null for anything else. */
export function detectFileType(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return null
  return SIGNATURES.find(([, matches]) => matches(bytes))?.[0] ?? null
}

/**
 * A file name that is safe to store and show: no folders, no control characters, at most
 * `maxLength` characters, ending in the extension of its real type.
 */
export function cleanFileName(raw, type, maxLength) {
  let name = ''
  try {
    name = decodeURIComponent(String(raw ?? ''))
  } catch {
    name = String(raw ?? '')
  }
  name = name
    .split(/[\\/]/)
    .pop()
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
  const extension = EXTENSIONS[type]
  const base = name.replace(/\.[^.]*$/, '').trim() || 'file'
  return `${base.slice(0, maxLength - extension.length - 1)}.${extension}`
}

/**
 * The name as an RFC 5987 extended value. encodeURIComponent leaves ' ( ) * as they are, but the
 * grammar does not allow them, and storage that checks it (Backblaze B2) refuses a name such as
 * "images (4).jpeg" with 400 InvalidRequest.
 */
function extendedValue(name) {
  return encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
}

/** A Content-Disposition header that downloads (or, inline, shows) the file under its name. */
export function contentDisposition(name, { inline = false } = {}) {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${extendedValue(name)}`
}
