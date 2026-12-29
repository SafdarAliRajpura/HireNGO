import mongoose from 'mongoose'
import { FELLOWSHIP_AUDIENCES, FELLOWSHIP_LIMITS } from '../constants/fellowships.js'
import { ROLE_LIMITS } from '../constants/jobOptions.js'
import { isCalendarDate } from '../utils/istDate.js'

const { monthsMin, monthsMax } = FELLOWSHIP_LIMITS

// A fellowship (docs/MVP_SPEC.md, 7.6) is a role: an Opportunity whose type is 'fellowship'. Like
// an internship, it is posted with the same wizard and goes through the same review, saving and
// expiry as every other role, and its own API is /api/v1/fellowships. These are the terms only a
// fellowship has, kept on the role as role.fellowship. A draft may leave any of them out;
// publishing needs all four (services/rolePublishing.js).
export const fellowshipSchema = new mongoose.Schema(
  {
    // The monthly stipend, in whole rupees. A fellowship always pays one.
    stipend: { type: Number, min: 1, max: ROLE_LIMITS.payMax },
    // How long it lasts, in whole months.
    months: {
      type: Number,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= monthsMin && value <= monthsMax,
        message: `A fellowship lasts ${monthsMin} to ${monthsMax} months.`,
      },
    },
    // The day the cohort starts, in India, as "2027-07-01". A day, not a moment, so it never shifts.
    startDate: {
      type: String,
      validate: { validator: isCalendarDate, message: 'Enter the cohort start as a date, such as 2027-07-01.' },
    },
    // Who can apply (constants/fellowships.js), in that order.
    openTo: { type: [{ type: String, enum: FELLOWSHIP_AUDIENCES }], default: [] },
  },
  { _id: false },
)
