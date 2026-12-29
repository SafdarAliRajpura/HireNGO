import { logger } from '../config/logger.js'
import { reportError } from '../config/monitoring.js'

// Sends email:
// - tests keep every email in an outbox they can read;
// - with BREVO_API_KEY and EMAIL_FROM set, email goes out through Brevo's HTTP API (the hosted
//   demo cannot use SMTP, because Render's free plan blocks it);
// - otherwise development prints each email, links included, to the API log, and production
//   refuses to send, so a missing setting is noticed at once.
// See docs/decisions/0003-email-provider.md.

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email'
const SENDER_NAME = 'HireNGO'
const TIMEOUT_MS = 10_000

const outbox = []

/** Emails sent during tests, oldest first. */
export function getOutbox() {
  return outbox
}

export function clearOutbox() {
  outbox.length = 0
}

/** The team inbox that gets a copy of every Contact Us message (CONTACT_INBOX), or null when unset. */
export function contactInbox(env = process.env) {
  return env.CONTACT_INBOX?.trim() || null
}

/** How email leaves the server: 'outbox' (tests), 'brevo', 'log' (development) or 'off'. */
export function emailDelivery(env = process.env) {
  if (env.NODE_ENV === 'test') return 'outbox'
  if (env.BREVO_API_KEY && env.EMAIL_FROM) return 'brevo'
  return env.NODE_ENV === 'production' ? 'off' : 'log'
}

/**
 * Sends one email through Brevo, as plain text and, when it has one, HTML, and resolves with its
 * message id. With replyTo, answering the email writes to that address. Throws when Brevo cannot
 * be reached or does not accept it; the error never includes the API key.
 */
export async function sendWithBrevo({ to, subject, text, html, replyTo }, { apiKey, from }) {
  let response
  try {
    response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: { 'api-key': apiKey, accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: SENDER_NAME, email: from },
        to: [{ email: to }],
        subject,
        textContent: text,
        ...(html ? { htmlContent: html } : {}),
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (error) {
    throw new Error(`Could not reach Brevo: ${error.message}`)
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const reason = [body?.code, body?.message].filter(Boolean).join(': ') || response.statusText
    throw new Error(`Brevo did not accept the email (${response.status}): ${reason}`)
  }
  return body?.messageId ?? null
}

/** Sends { to, subject, text, html?, replyTo? }. A failure is logged, reported to error tracking and thrown. */
export async function sendEmail(email) {
  const delivery = emailDelivery()
  if (delivery === 'outbox') {
    outbox.push(email)
    return
  }
  if (delivery === 'log') {
    logger.info({ to: email.to, subject: email.subject }, `Email (development only, not sent):\n${email.text}`)
    return
  }

  try {
    if (delivery === 'off') {
      throw new Error('No email provider is configured (BREVO_API_KEY and EMAIL_FROM), so the email was not sent.')
    }
    const messageId = await sendWithBrevo(email, { apiKey: process.env.BREVO_API_KEY, from: process.env.EMAIL_FROM })
    // The subject and Brevo's id are enough to find it in Brevo's logs; the address stays out.
    logger.info({ subject: email.subject, messageId }, 'Email sent')
  } catch (error) {
    logger.error({ subject: email.subject, err: error }, 'Email not sent')
    reportError(error)
    throw error
  }
}
