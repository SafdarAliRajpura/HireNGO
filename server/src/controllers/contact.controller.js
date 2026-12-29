import mongoose from 'mongoose'
import { appUrl } from '../config/appUrl.js'
import { logger } from '../config/logger.js'
import { contactCopy, contactReceived } from '../emails/contact.js'
import ContactMessage from '../models/ContactMessage.js'
import { contactInbox, sendEmail } from '../services/mailer.js'

// The Contact Us form (Week 2). Messages are saved for staff, the sender gets a confirmation, and
// the team inbox (CONTACT_INBOX) gets a copy it can reply to.

/** A short code to quote, such as 3F9A2C: the last six hex digits of an id, in capitals. */
const referenceOf = (id) => String(id).slice(-6).toUpperCase()

/**
 * POST /api/v1/contact (anyone): { name, email, topic, message } -> 201 { received, reference }.
 * A message whose hidden field is filled in came from a bot: it gets the same answer, so the bot
 * learns nothing, but is neither saved nor emailed.
 */
export async function sendContactMessage(req, res) {
  const { website, ...fields } = req.valid.body
  const _id = new mongoose.Types.ObjectId()
  if (website) {
    logger.info('Contact form: the hidden field was filled in, so the message was dropped')
    res.status(201).json({ received: true, reference: referenceOf(_id) })
    return
  }

  const message = await ContactMessage.create({ _id, ...fields, reference: referenceOf(_id) })
  res.status(201).json({ received: true, reference: message.reference })

  // The emails go after the answer, so the sender is not kept waiting. The mailer logs and reports
  // a failure; the message is saved for staff either way.
  const site = appUrl()
  const inbox = contactInbox()
  const emails = [contactReceived({ message, appUrl: site })]
  if (inbox) emails.push(contactCopy({ message, to: inbox, appUrl: site }))
  void Promise.allSettled(emails.map((email) => sendEmail(email)))
}
