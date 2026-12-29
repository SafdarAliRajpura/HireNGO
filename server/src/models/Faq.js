import mongoose from 'mongoose'
import { FAQ_AUDIENCES, FAQ_LIMITS } from '../constants/faqs.js'

const { ObjectId } = mongoose.Schema.Types

// One question on the FAQ page (Week 2). Staff write, reorder and hide them at /admin/faq.
const faqSchema = new mongoose.Schema(
  {
    audience: { type: String, enum: FAQ_AUDIENCES, required: true },
    question: { type: String, required: true, trim: true, maxlength: FAQ_LIMITS.questionMax },
    // Plain text; a blank line starts a new paragraph.
    answer: { type: String, required: true, maxlength: FAQ_LIMITS.answerMax },
    // The question's address on the page (/faq#slug). It is set once, so links keep working
    // when the wording changes.
    slug: { type: String, required: true, unique: true },
    // The order within its audience, lowest first.
    position: { type: Number, required: true, min: 0 },
    // A hidden question stays here for staff but leaves the public page.
    visible: { type: Boolean, default: true },
    // The users collection belongs to the sign-in service, so these hold its _id without a ref.
    // Empty for the questions the seed adds.
    createdBy: { type: ObjectId, default: null },
    updatedBy: { type: ObjectId, default: null },
  },
  { collection: 'faqs', timestamps: true },
)

faqSchema.index({ audience: 1, position: 1 })

export default mongoose.model('Faq', faqSchema)
