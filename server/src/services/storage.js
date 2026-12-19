import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { AwsClient } from 'aws4fetch'
import { FILE_LINK_SECONDS } from '../constants/files.js'

// Stores uploaded files (docs/decisions/0004-file-storage.md):
// - with the five STORAGE_* settings, in a private bucket through the S3 API (Backblaze B2 for the
//   demo; any S3-compatible service works);
// - tests, and development without the settings, keep files in memory, with links that the API
//   serves itself (GET /api/v1/files/local/:token);
// - production without the settings refuses uploads, so a missing setting is noticed at once.

const SETTINGS = ['STORAGE_ENDPOINT', 'STORAGE_REGION', 'STORAGE_BUCKET', 'STORAGE_ACCESS_KEY_ID', 'STORAGE_SECRET_ACCESS_KEY']
const TIMEOUT_MS = 20_000
export const LOCAL_LINK_PATH = '/api/v1/files/local'

function setting(env, name) {
  return String(env[name] ?? '').trim()
}

/**
 * The bucket settings, forgiving of how they were pasted: spaces around a value are dropped, and
 * an endpoint copied without https:// (as Backblaze shows it) gets it.
 */
function bucketSettings(env) {
  const endpoint = setting(env, 'STORAGE_ENDPOINT').replace(/\/+$/, '')
  return {
    endpoint: /^https?:\/\//i.test(endpoint) ? endpoint : `https://${endpoint}`,
    region: setting(env, 'STORAGE_REGION'),
    bucket: setting(env, 'STORAGE_BUCKET'),
    accessKeyId: setting(env, 'STORAGE_ACCESS_KEY_ID'),
    secretAccessKey: setting(env, 'STORAGE_SECRET_ACCESS_KEY'),
  }
}

/** Where files go: 'memory' (tests, development without settings), 's3', or 'off'. */
export function storageMode(env = process.env) {
  if (env.NODE_ENV === 'test') return 'memory'
  if (SETTINGS.every((name) => setting(env, name))) return 's3'
  return env.NODE_ENV === 'production' ? 'off' : 'memory'
}

/** The bucket's origin, for the Content Security Policy's img-src, or null when files stay here. */
export function storageOrigin(env = process.env) {
  if (storageMode(env) !== 's3') return null
  try {
    return new URL(bucketSettings(env).endpoint).origin
  } catch {
    return null
  }
}

/** Thrown when files cannot be stored or reached. status is 503 when storage is off, else 502. */
export class StorageError extends Error {
  constructor(message, status = 502) {
    super(message)
    this.status = status
  }
}

// ---------- In memory ----------

const memory = new Map()
// Signs local links; a new key at each start, like the files themselves.
const localKey = randomBytes(32)

function localSignature(payload) {
  return createHmac('sha256', localKey).update(payload).digest('base64url')
}

/** The object a local link points to, or null when the link is wrong or has expired. */
export function readLocalLink(token, now = Date.now()) {
  const [encodedKey, expires, signature] = String(token).split('.')
  if (!encodedKey || !expires || !signature) return null
  const expected = Buffer.from(localSignature(`${encodedKey}.${expires}`))
  const given = Buffer.from(signature)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  if (Number(expires) * 1000 < now) return null
  return memory.get(Buffer.from(encodedKey, 'base64url').toString('utf8')) ?? null
}

/** Files kept in memory, for tests. */
export function memoryObjects() {
  return memory
}

// ---------- S3 ----------

let s3 = null

function s3Client(env) {
  const { endpoint, region, bucket, accessKeyId, secretAccessKey } = bucketSettings(env)
  const signature = [endpoint, region, bucket, accessKeyId, secretAccessKey].join('\n')
  if (s3?.signature !== signature) {
    s3 = {
      signature,
      client: new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region, retries: 2 }),
      base: `${endpoint}/${encodeURIComponent(bucket)}`,
    }
  }
  return s3
}

function objectUrl(base, key) {
  return `${base}/${key.split('/').map(encodeURIComponent).join('/')}`
}

async function s3Request(env, key, init, action) {
  const { client, base } = s3Client(env)
  let response
  try {
    response = await client.fetch(objectUrl(base, key), { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch (error) {
    throw new StorageError(`Could not reach file storage to ${action}: ${error.message}`)
  }
  if (!response.ok) {
    // The service's error code and message, such as "InvalidRequest: ...". They never hold the keys.
    const text = await response.text().catch(() => '')
    const code = text.match(/<Code>([^<]+)<\/Code>/)?.[1] ?? response.statusText
    const message = text.match(/<Message>([^<]+)<\/Message>/)?.[1]
    const detail = message ? `${code}: ${message.slice(0, 300)}` : code
    throw new StorageError(`File storage refused to ${action} (${response.status}): ${detail}`)
  }
  return response
}

// ---------- The storage API ----------

/**
 * Stores bytes under key, with their type and the Content-Disposition the file is served with.
 * Throws StorageError when storage is off or does not accept them.
 */
export async function putObject(key, body, { contentType, disposition }, env = process.env) {
  const mode = storageMode(env)
  if (mode === 'off') throw new StorageError('File storage is not set up (the STORAGE_* settings).', 503)
  if (mode === 'memory') {
    memory.set(key, { body: Buffer.from(body), contentType, disposition })
    return
  }
  // The body's SHA-256 is signed too (rather than UNSIGNED-PAYLOAD), which every S3-compatible
  // service accepts.
  const headers = {
    'content-type': contentType,
    'content-disposition': disposition,
    'x-amz-content-sha256': createHash('sha256').update(body).digest('hex'),
  }
  await s3Request(env, key, { method: 'PUT', body, headers }, 'store a file')
}

/** Deletes the object under key. Missing objects are not an error. */
export async function deleteObject(key, env = process.env) {
  const mode = storageMode(env)
  if (mode === 'memory') {
    memory.delete(key)
    return
  }
  if (mode === 'off') return
  await s3Request(env, key, { method: 'DELETE' }, 'delete a file')
}

/** A link to the object that works for FILE_LINK_SECONDS: { url, expiresAt }. */
export async function objectLink(key, env = process.env, now = Date.now()) {
  const mode = storageMode(env)
  if (mode === 'off') throw new StorageError('File storage is not set up (the STORAGE_* settings).', 503)
  const expires = Math.floor(now / 1000) + FILE_LINK_SECONDS
  const expiresAt = new Date(expires * 1000).toISOString()

  if (mode === 'memory') {
    const encodedKey = Buffer.from(key, 'utf8').toString('base64url')
    const token = `${encodedKey}.${expires}.${localSignature(`${encodedKey}.${expires}`)}`
    return { url: `${LOCAL_LINK_PATH}/${token}`, expiresAt }
  }

  const { client, base } = s3Client(env)
  const signed = await client.sign(`${objectUrl(base, key)}?X-Amz-Expires=${FILE_LINK_SECONDS}`, {
    method: 'GET',
    aws: { signQuery: true },
  })
  return { url: signed.url, expiresAt }
}
