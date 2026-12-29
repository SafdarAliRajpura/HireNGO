import mongoose from 'mongoose'
import { DURATION_UNITS, INTERNSHIP_LIMITS, monthsOf } from '../constants/internships.js'
import { ROLE_LIMITS } from '../constants/jobOptions.js'

// An internship (docs/MVP_SPEC.md, 7.6) is a role: an Opportunity whose type is 'internship'. It
// is posted with the same wizard and goes through the same review, saving and expiry as every
// other role, and its own API is /api/v1/internships. These are the terms only an internship has,
// kept on the role as role.internship. A draft may leave any of them out; publishing needs paid,
// the stipend when it is paid, and the duration (services/rolePublishing.js).
export const internshipSchema = new mongoose.Schema(
  {
    // Whether it pays a stipend, and how much a month, in whole rupees.
    paid: { type: Boolean },
    stipend: { type: Number, min: 1, max: ROLE_LIMITS.payMax },
    // Whether it counts for academic credit at the intern's college, and how many credits if known.
    credit: { type: Boolean, default: false },
    credits: { type: Number, min: 1, max: INTERNSHIP_LIMITS.creditsMax },
    // How long it lasts, in weeks or months.
    duration: {
      type: Number,
      validate: {
        validator(value) {
          const { min, max } = INTERNSHIP_LIMITS[this.durationUnit] ?? INTERNSHIP_LIMITS.months
          return Number.isInteger(value) && value >= min && value <= max
        },
        message: 'An internship lasts 1 to 52 weeks, or 1 to 12 months.',
      },
    },
    durationUnit: { type: String, enum: DURATION_UNITS, default: 'months' },
    // The duration in months, for the listing's filters. Set from the duration.
    months: { type: Number },
  },
  { _id: false },
)

internshipSchema.pre('validate', function setMonths() {
  this.months = this.duration ? monthsOf(this.duration, this.durationUnit) : undefined
})
