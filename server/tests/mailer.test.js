// Sending email through Brevo, and choosing how email leaves the server (docs/decisions/0003).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emailDelivery, sendEmail, sendWithBrevo } from '../src/services/mailer.js'

const EMAIL = { to: 'asha@test.example', subject: 'Confirm your email for HireNGO', text: 'Hi Asha,\n\nA link.' }
const SETTINGS = { apiKey: 'xkeysib-test-key', from: 'hello@hirengo.example' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function stubBrevo(status, body) {
  const fetch = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('email delivery', () => {
  it('keeps email in the outbox in tests, and otherwise sends it only with both settings', () => {
    expect(emailDelivery({ NODE_ENV: 'test', BREVO_API_KEY: 'k', EMAIL_FROM: 'a@b.example' })).toBe('outbox')
    expect(emailDelivery({ NODE_ENV: 'production', BREVO_API_KEY: 'k', EMAIL_FROM: 'a@b.example' })).toBe('brevo')
    expect(emailDelivery({ NODE_ENV: 'development', BREVO_API_KEY: 'k', EMAIL_FROM: 'a@b.example' })).toBe('brevo')
    expect(emailDelivery({ NODE_ENV: 'production', BREVO_API_KEY: 'k' })).toBe('off')
    expect(emailDelivery({ NODE_ENV: 'production' })).toBe('off')
    expect(emailDelivery({ NODE_ENV: 'development' })).toBe('log')
  })
})

describe('Brevo', () => {
  it('sends plain text from HireNGO and returns the message id', async () => {
    const fetch = stubBrevo(201, { messageId: '<201798300811.5787683@relay.example>' })

    await expect(sendWithBrevo(EMAIL, SETTINGS)).resolves.toBe('<201798300811.5787683@relay.example>')

    const [url, request] = fetch.mock.calls[0]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect(request.method).toBe('POST')
    expect(request.headers['api-key']).toBe(SETTINGS.apiKey)
    expect(JSON.parse(request.body)).toEqual({
      sender: { name: 'HireNGO', email: SETTINGS.from },
      to: [{ email: EMAIL.to }],
      subject: EMAIL.subject,
      textContent: EMAIL.text,
    })
  })

  it('sends the HTML version too when the email has one', async () => {
    const fetch = stubBrevo(201, { messageId: '<1@relay.example>' })

    await sendWithBrevo({ ...EMAIL, html: '<p>Hi Asha</p>' }, SETTINGS)

    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.textContent).toBe(EMAIL.text)
    expect(body.htmlContent).toBe('<p>Hi Asha</p>')
  })

  it('sets the reply-to address when the email has one, so answers go to the sender', async () => {
    const fetch = stubBrevo(201, { messageId: '<2@relay.example>' })
    await sendWithBrevo({ ...EMAIL, replyTo: 'asha@example.org' }, SETTINGS)
    expect(JSON.parse(fetch.mock.calls[0][1].body).replyTo).toEqual({ email: 'asha@example.org' })
    await sendWithBrevo(EMAIL, SETTINGS)
    expect(JSON.parse(fetch.mock.calls[1][1].body)).not.toHaveProperty('replyTo')
  })

  it('says why Brevo refused, without the key', async () => {
    stubBrevo(401, { code: 'unauthorized', message: 'Key not found' })

    const error = await sendWithBrevo(EMAIL, SETTINGS).catch((caught) => caught)
    expect(error.message).toBe('Brevo did not accept the email (401): unauthorized: Key not found')
    expect(error.message).not.toContain(SETTINGS.apiKey)
  })

  it('says when Brevo cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))
    await expect(sendWithBrevo(EMAIL, SETTINGS)).rejects.toThrow('Could not reach Brevo: fetch failed')
  })

  it('is what sendEmail uses outside tests, which refuses to send without the settings', async () => {
    const fetch = stubBrevo(201, { messageId: '<1@relay.example>' })
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('BREVO_API_KEY', SETTINGS.apiKey)
    vi.stubEnv('EMAIL_FROM', SETTINGS.from)

    await sendEmail(EMAIL)
    expect(fetch).toHaveBeenCalledOnce()

    vi.stubEnv('BREVO_API_KEY', '')
    await expect(sendEmail(EMAIL)).rejects.toThrow('No email provider is configured')
    expect(fetch).toHaveBeenCalledOnce()
  })
})
