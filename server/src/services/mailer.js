import { logger } from '../config/logger.js'

// Sends email. There is no email provider yet (Resend or SES comes with the sign-up pages in
// Phase 1), so for now:
// - development prints each email, links included, to the API log;
// - tests keep every email in an outbox they can read;
// - production refuses to send, so a missing provider is noticed at once.

const outbox = []

/** Emails sent during tests, oldest first. */
export function getOutbox() {
  return outbox
}

export function clearOutbox() {
  outbox.length = 0
}

/** Sends { to, subject, text }. */
export async function sendEmail(email) {
  const env = process.env.NODE_ENV
  if (env === 'test') {
    outbox.push(email)
    return
  }
  if (env === 'production') {
    throw new Error('No email provider is configured, so the email could not be sent.')
  }
  logger.info({ to: email.to, subject: email.subject }, `Email (development only, not sent):\n${email.text}`)
}
