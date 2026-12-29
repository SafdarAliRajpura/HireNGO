import Opportunity from '../models/Opportunity.js'

// Before internships were a kind of role, an NGO posted one as a paid job or a volunteer role
// whose commitment was 'internship'. Each such role becomes an internship: paid when it had pay,
// whose monthly amount becomes the stipend, and unpaid otherwise; full-time, or part-time when it
// asked for fewer than 30 hours a week. Its length was never asked for, so the NGO adds it the
// next time it edits the role. It runs as the server starts and finds nothing once all have moved.

const PART_TIME_BELOW_HOURS = 30

/** The internship terms for a role that had `pay`. */
function termsFrom(pay) {
  const monthly = pay?.min > 0 ? Math.round(pay.period === 'year' ? pay.min / 12 : pay.min) : null
  return monthly ? { paid: true, stipend: monthly, credit: false, durationUnit: 'months' } : { paid: false, credit: false, durationUnit: 'months' }
}

/** Moves every role whose commitment is 'internship' to the internship type. Returns how many moved. */
export async function moveInternshipCommitments() {
  const roles = await Opportunity.find({ commitment: 'internship' }).select('pay hoursPerWeek').lean()
  if (roles.length === 0) return 0
  await Opportunity.bulkWrite(
    roles.map((role) => ({
      updateOne: {
        filter: { _id: role._id, commitment: 'internship' },
        update: {
          $set: {
            type: 'internship',
            commitment: role.hoursPerWeek && role.hoursPerWeek < PART_TIME_BELOW_HOURS ? 'part-time' : 'full-time',
            internship: termsFrom(role.pay),
          },
          $unset: { pay: '' },
        },
      },
    })),
    // Not a change the NGO made, so its "last changed" time stays as it was.
    { timestamps: false },
  )
  return roles.length
}
