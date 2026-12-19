// File storage (services/storage.js) and the checks on uploaded files (utils/fileType.js).
import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  LOCAL_LINK_PATH,
  StorageError,
  deleteObject,
  objectLink,
  putObject,
  readLocalLink,
  storageMode,
  storageOrigin,
} from '../src/services/storage.js'
import { cleanFileName, contentDisposition, detectFileType } from '../src/utils/fileType.js'
import { JPEG, PDF, PNG, WEBP } from './helpers/files.js'

const S3 = {
  NODE_ENV: 'production',
  STORAGE_ENDPOINT: 'https://s3.eu-central-003.backblazeb2.com',
  STORAGE_REGION: 'eu-central-003',
  STORAGE_BUCKET: 'hirengo-files',
  STORAGE_ACCESS_KEY_ID: 'test-key-id',
  STORAGE_SECRET_ACCESS_KEY: 'test-secret',
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('storageMode', () => {
  it('keeps files in memory in tests, whatever is set', () => {
    expect(storageMode({ ...S3, NODE_ENV: 'test' })).toBe('memory')
  })

  it('uses the bucket when all five settings are set', () => {
    expect(storageMode(S3)).toBe('s3')
    expect(storageMode({ ...S3, NODE_ENV: 'development' })).toBe('s3')
  })

  it('keeps files in memory in development without the settings', () => {
    expect(storageMode({ NODE_ENV: 'development' })).toBe('memory')
  })

  it('is off in production when a setting is missing', () => {
    expect(storageMode({ ...S3, STORAGE_BUCKET: '' })).toBe('off')
  })

  it('gives the bucket origin for the Content Security Policy only when files go there', () => {
    expect(storageOrigin(S3)).toBe('https://s3.eu-central-003.backblazeb2.com')
    expect(storageOrigin({ NODE_ENV: 'development' })).toBeNull()
  })
})

describe('in memory', () => {
  const env = { NODE_ENV: 'test' }

  it('serves a stored file through a signed local link for five minutes', async () => {
    await putObject('logo/a/1', PNG, { contentType: 'image/png', disposition: 'inline' }, env)
    const now = Date.UTC(2026, 11, 18, 10)
    const { url, expiresAt } = await objectLink('logo/a/1', env, now)

    expect(url.startsWith(`${LOCAL_LINK_PATH}/`)).toBe(true)
    expect(expiresAt).toBe(new Date(now + 300_000).toISOString())
    const token = url.slice(LOCAL_LINK_PATH.length + 1)
    expect(readLocalLink(token, now)).toMatchObject({ contentType: 'image/png', disposition: 'inline' })
    expect(readLocalLink(token, now).body.equals(PNG)).toBe(true)
    expect(readLocalLink(token, now + 301_000)).toBeNull()
  })

  it('refuses a link that was changed', async () => {
    await putObject('logo/a/2', PNG, { contentType: 'image/png', disposition: 'inline' }, env)
    const { url } = await objectLink('logo/a/2', env)
    const token = url.slice(LOCAL_LINK_PATH.length + 1)
    const [, expires, signature] = token.split('.')
    const otherKey = Buffer.from('logo/a/1').toString('base64url')
    expect(readLocalLink(`${otherKey}.${expires}.${signature}`)).toBeNull()
    expect(readLocalLink('nonsense')).toBeNull()
  })

  it('deletes a file', async () => {
    await putObject('logo/a/3', PNG, { contentType: 'image/png', disposition: 'inline' }, env)
    const { url } = await objectLink('logo/a/3', env)
    await deleteObject('logo/a/3', env)
    expect(readLocalLink(url.slice(LOCAL_LINK_PATH.length + 1))).toBeNull()
  })
})

describe('in a bucket', () => {
  it('stores a file with a signed PUT, keeping its type and disposition', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }))
    await putObject('verification/org1/abc', PDF, { contentType: 'application/pdf', disposition: 'attachment' }, S3)

    const request = fetch.mock.calls[0][0]
    expect(request.method).toBe('PUT')
    expect(request.url).toBe('https://s3.eu-central-003.backblazeb2.com/hirengo-files/verification/org1/abc')
    expect(request.headers.get('content-type')).toBe('application/pdf')
    expect(request.headers.get('content-disposition')).toBe('attachment')
    expect(request.headers.get('x-amz-content-sha256')).toBe(createHash('sha256').update(PDF).digest('hex'))
    expect(request.headers.get('authorization')).toMatch(/^AWS4-HMAC-SHA256 Credential=test-key-id\/\d{8}\/eu-central-003\/s3\//)
    expect(request.headers.get('authorization')).toMatch(/SignedHeaders=[^,]*content-disposition[^,]*x-amz-content-sha256/)
  })

  it('forgives an endpoint pasted without https:// and spaces around the settings', async () => {
    const pasted = {
      ...S3,
      STORAGE_ENDPOINT: ' s3.eu-central-003.backblazeb2.com/ ',
      STORAGE_REGION: 'eu-central-003 ',
      STORAGE_BUCKET: ' hirengo-files',
      STORAGE_ACCESS_KEY_ID: 'test-key-id\n',
      STORAGE_SECRET_ACCESS_KEY: ' test-secret ',
    }
    expect(storageMode(pasted)).toBe('s3')
    expect(storageOrigin(pasted)).toBe('https://s3.eu-central-003.backblazeb2.com')
    expect(storageMode({ ...S3, STORAGE_BUCKET: '  ' })).toBe('off')

    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }))
    await putObject('logo/org1/abc', PNG, { contentType: 'image/png', disposition: 'inline' }, pasted)
    const request = fetch.mock.calls[0][0]
    expect(request.url).toBe('https://s3.eu-central-003.backblazeb2.com/hirengo-files/logo/org1/abc')
    expect(request.headers.get('authorization')).toMatch(/^AWS4-HMAC-SHA256 Credential=test-key-id\/\d{8}\/eu-central-003\/s3\//)
  })

  it('reports a refusal without the keys', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<Error><Code>AccessDenied</Code></Error>', { status: 403 }),
    )
    const failure = putObject('logo/x/1', PNG, { contentType: 'image/png', disposition: 'inline' }, S3)
    await expect(failure).rejects.toThrow(StorageError)
    await expect(failure).rejects.toThrow('File storage refused to store a file (403): AccessDenied')
    await expect(failure).rejects.not.toThrow(/test-secret/)
  })

  it("keeps the service's message with its code", async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<Error><Code>InvalidRequest</Code><Message>bad header</Message></Error>', { status: 400 }),
    )
    const failure = putObject('logo/x/1', PNG, { contentType: 'image/png', disposition: 'inline' }, S3)
    await expect(failure).rejects.toThrow('File storage refused to store a file (400): InvalidRequest: bad header')
  })

  it('gives a presigned link that works for five minutes', async () => {
    const { url, expiresAt } = await objectLink('logo/org1/abc', S3, Date.UTC(2026, 11, 18, 10))
    const link = new URL(url)
    expect(link.origin + link.pathname).toBe('https://s3.eu-central-003.backblazeb2.com/hirengo-files/logo/org1/abc')
    expect(link.searchParams.get('X-Amz-Expires')).toBe('300')
    expect(link.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/)
    expect(url).not.toContain('test-secret')
    expect(expiresAt).toBe('2026-12-18T10:05:00.000Z')
  })

  it('refuses to store or link files when storage is off', async () => {
    const off = { NODE_ENV: 'production' }
    await expect(putObject('a', PNG, { contentType: 'image/png', disposition: 'inline' }, off)).rejects.toMatchObject({
      status: 503,
    })
    await expect(objectLink('a', off)).rejects.toMatchObject({ status: 503 })
  })
})

describe('uploaded files', () => {
  it('tells the type from the first bytes', () => {
    expect(detectFileType(PDF)).toBe('application/pdf')
    expect(detectFileType(PNG)).toBe('image/png')
    expect(detectFileType(JPEG)).toBe('image/jpeg')
    expect(detectFileType(WEBP)).toBe('image/webp')
    expect(detectFileType(Buffer.from('<html><script>alert(1)</script></html>'))).toBeNull()
    expect(detectFileType(Buffer.from('%PDF'))).toBeNull()
  })

  it('keeps a safe name ending in the real extension', () => {
    expect(cleanFileName('Registration%20Certificate.pdf', 'application/pdf', 120)).toBe('Registration Certificate.pdf')
    expect(cleanFileName('../../etc/passwd', 'image/png', 120)).toBe('passwd.png')
    expect(cleanFileName('logo.exe', 'image/jpeg', 120)).toBe('logo.jpg')
    expect(cleanFileName('', 'application/pdf', 120)).toBe('file.pdf')
    expect(cleanFileName('a'.repeat(200), 'application/pdf', 120)).toHaveLength(120)
  })

  it('names the file in Content-Disposition, with a plain-text fallback', () => {
    expect(contentDisposition('प्रमाण पत्र.pdf')).toMatch(/^attachment; filename="[_ ]+\.pdf"; filename\*=UTF-8''%E0/)
    expect(contentDisposition('logo.png', { inline: true })).toMatch(/^inline; filename="logo.png"/)
  })

  it("encodes ' ( ) * in the extended name, as RFC 5987 asks", () => {
    expect(contentDisposition('images (4).jpeg', { inline: true })).toBe(
      `inline; filename="images (4).jpeg"; filename*=UTF-8''images%20%284%29.jpeg`,
    )
    for (const name of ["it's (final)*.pdf", 'प्रमाण पत्र (1).pdf', 'a!b~c-d_e.f.pdf']) {
      const value = contentDisposition(name).split("filename*=UTF-8''")[1]
      expect(value).toMatch(/^(?:[A-Za-z0-9!#$&+\-.^_`|~]|%[0-9A-F]{2})+$/)
      expect(decodeURIComponent(value)).toBe(name)
    }
  })
})
