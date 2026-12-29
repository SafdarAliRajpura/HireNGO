import mongoose from 'mongoose'
import { CONTACT_KEPT_FOR_SECONDS, CONTACT_LIMITS, CONTACT_STATUSES, CONTACT_TOPICS } from '../constants/contact.js'
import { EMAIL_MAX_LENGTH } from '../constants/organizations.js'

const { ObjectId } = mongoose.Schema.Types

// One message sent through the Contact Us form (Week 2). Staff read them at /admin/contact and mark
// them handled once they have replied by email. MongoDB deletes each one 12 months after it arrived.
const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: CONTACT_LIMITS.nameMax },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: EMAIL_MAX_LENGTH },
    topic: { type: String, enum: CONTACT_TOPICS, required: true },
    // Plain text; a blank line starts a new paragraph.
    message: { type: String, required: true, maxlength: CONTACT_LIMITS.messageMax },
    // A short code the sender and staff can quote, such as 3F9A2C.
    reference: { type: String, required: true },
    status: { type: String, enum: CONTACT_STATUSES, default: 'new' },
    // Who marked it handled, and when; empty while it is new. The users collection belongs to the
    // sign-in service, so this holds its _id without a ref.
    handledAt: { type: Date, default: null },
    handledBy: { type: ObjectId, default: null },
  },
  { collection: 'contactMessages', timestamps: true },
)

contactMessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: CONTACT_KEPT_FOR_SECONDS })
contactMessageSchema.index({ status: 1, createdAt: 1 })
contactMessageSchema.index({ status: 1, handledAt: -1 })

export default mongoose.model('ContactMessage', contactMessageSchema)
