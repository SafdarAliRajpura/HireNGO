import { z } from 'zod'
import {
  CATEGORIES,
  COMMITMENTS,
  JOB_TYPES,
  NGO_CLOSE_REASONS,
  OPPORTUNITY_STATUSES,
  PAY_PERIODS,
  QUESTION_KINDS,
  ROLE_LIMITS,
  WORK_MODES,
  YES_NO,
} from '../constants/jobOptions.js'
import { FELLOWSHIP_AUDIENCES, FELLOWSHIP_LIMITS } from '../constants/fellowships.js'
import { DURATION_UNITS, INTERNSHIP_LIMITS } from '../constants/internships.js'
import { EMAIL_MAX_LENGTH } from '../constants/organizations.js'
import { MAX_PAGE } from '../constants/paging.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'
import { ROLE_SDGS_MAX } from '../constants/sdgs.js'
import { endOfIstDay, isCalendarDate } from '../utils/istDate.js'
import { optional, wholeNumber } from './opportunities.schemas.js'
import { sdgList } from './sdgs.schemas.js'

const statusMessage = `Unknown status. Use one of: ${OPPORTUNITY_STATUSES.join(', ')}.`

/** GET /api/v1/orgs/:orgId/opportunities: one status or every role, and the page. */
export const orgOpportunitiesQuery = z.strictObject({
  status: optional(z.enum(OPPORTUNITY_STATUSES, { error: statusMessage })),
  page: wholeNumber('page', MAX_PAGE),
})

/** POST /api/v1/orgs/:orgId/opportunities/:id/close: why the role is closing. */
export const closeOpportunityBody = z.strictObject({
  reason: z.enum(NGO_CLOSE_REASONS, {
    error: 'Choose why the role is closing: filled (you found someone) or ngo (another reason).',
  }),
})

// Writing a role (B6). The wizard saves a draft as the NGO types, so these checks only keep each
// field the right shape and size: a draft may be half written. What a role needs before it goes
// live is checked on publish (services/rolePublishing.js).

const LIMITS = ROLE_LIMITS

// Inner spaces collapse to one.
const tidy = (value) => value.trim().replace(/\s+/g, ' ')

const text = (label) => z.string({ error: `${label} must be text.` })

const line = (label, max, message) => text(label).transform(tidy).pipe(z.string().max(max, message))

const choice = (values, message) => z.enum(values, { error: message }).nullable()

const wholeIn = (label, min, max) => {
  const message = `${label} must be a whole number from ${min} to ${max}.`
  return z.number({ error: message }).int(message).min(min, message).max(max, message).nullable()
}

/** Blank items are dropped and repeats kept once, whatever their case. */
function distinct(items) {
  const seen = new Set()
  return items.filter((item) => {
    const key = item.toLowerCase()
    if (item === '' || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** A list of short texts, one per line in the wizard: paragraphs, duties, skills. */
function itemList(label, { max, length, each, many }) {
  return z
    .array(line(label, length, `Keep each ${each} to ${length} characters.`), { error: `${label} must be a list.` })
    .transform(distinct)
    .pipe(z.array(z.string()).max(max, `Add up to ${max} ${many}.`))
}

const rupees = (label) => {
  const message = `${label} must be whole rupees, up to ${LIMITS.payMax.toLocaleString('en-IN')}.`
  return z.number({ error: message }).int(message).min(0, message).max(LIMITS.payMax, message).nullable().default(null)
}

// An internship's terms. Whether the stipend, credits and length are needed is checked on publish.
const stipendMessage = `Enter the stipend in whole rupees, more than ₹0 and up to ${LIMITS.payMax.toLocaleString('en-IN')}. For no stipend, choose unpaid.`
const { weeks, months, creditsMax } = INTERNSHIP_LIMITS
const durationMessage = `An internship lasts ${weeks.min} to ${weeks.max} weeks, or ${months.min} to ${months.max} months.`
const internship = z
  .strictObject({
    paid: z.boolean({ error: 'paid must be true or false.' }).nullable().default(null),
    stipend: z
      .number({ error: stipendMessage })
      .int(stipendMessage)
      .min(1, stipendMessage)
      .max(LIMITS.payMax, stipendMessage)
      .nullable()
      .default(null),
    credit: z.boolean({ error: 'credit must be true or false.' }).default(false),
    credits: wholeIn('Credits', 1, creditsMax).default(null),
    duration: z.number({ error: durationMessage }).int(durationMessage).min(1, durationMessage).nullable().default(null),
    durationUnit: z.enum(DURATION_UNITS, { error: 'The length is in weeks or months.' }).default('months'),
  })
  .superRefine((terms, ctx) => {
    const { max } = INTERNSHIP_LIMITS[terms.durationUnit]
    if (terms.duration != null && terms.duration > max) ctx.addIssue({ code: 'custom', path: ['duration'], message: durationMessage })
  })

// A fellowship's terms. That each is given, and that the cohort starts on or after the closing
// date, is checked on publish. Who can apply comes back without repeats, in the usual order.
const fellowshipStipendMessage = `Enter the stipend in whole rupees, more than ₹0 and up to ${LIMITS.payMax.toLocaleString('en-IN')}.`
const audienceMessage = `Choose who can apply from: ${FELLOWSHIP_AUDIENCES.join(', ')}.`
const fellowship = z.strictObject({
  stipend: z
    .number({ error: fellowshipStipendMessage })
    .int(fellowshipStipendMessage)
    .min(1, fellowshipStipendMessage)
    .max(LIMITS.payMax, fellowshipStipendMessage)
    .nullable()
    .default(null),
  months: wholeIn('Months', FELLOWSHIP_LIMITS.monthsMin, FELLOWSHIP_LIMITS.monthsMax).default(null),
  startDate: text('Cohort start')
    .refine(isCalendarDate, 'Enter the cohort start as a date, such as 2027-07-01.')
    .nullable()
    .default(null),
  openTo: z
    .array(z.enum(FELLOWSHIP_AUDIENCES, { error: audienceMessage }), { error: audienceMessage })
    .transform((list) => FELLOWSHIP_AUDIENCES.filter((audience) => list.includes(audience)))
    .default([]),
})

const QUESTION_ID = /^q-[a-z0-9]{4,16}$/

// Text questions have no choices and no preferred answer; a yes-or-no question prefers yes, no or
// neither; a choice question prefers one of its own choices or none. Anything else is dropped.
const question = z
  .strictObject({
    id: text('Question id').regex(QUESTION_ID, 'Each question needs an id such as q-x7k2p.'),
    kind: z.enum(QUESTION_KINDS, { error: `Choose the kind of answer: ${QUESTION_KINDS.join(', ')}.` }),
    prompt: line('Question', LIMITS.promptLength, `Keep each question to ${LIMITS.promptLength} characters.`).default(''),
    options: z
      .array(line('Choice', LIMITS.optionLength, `Keep each choice to ${LIMITS.optionLength} characters.`), {
        error: 'Choices must be a list.',
      })
      .max(LIMITS.optionsMax, `Give up to ${LIMITS.optionsMax} choices.`)
      .default([]),
    required: z.boolean({ error: 'required must be true or false.' }).default(false),
    preferred: text('Preferred answer').transform(tidy).nullable().default(null),
  })
  .transform((entry) => {
    const options = entry.kind === 'choice' ? distinct(entry.options) : []
    const answers = entry.kind === 'yesno' ? YES_NO : options
    const preferred = entry.kind !== 'text' && answers.includes(entry.preferred) ? entry.preferred : null
    return { ...entry, options, preferred }
  })

const roleFields = {
  title: z
    .string({ error: (issue) => (issue.input === undefined ? 'Give the role a title.' : 'Title must be text.') })
    .transform(tidy)
    .pipe(z.string().min(1, 'Give the role a title.').max(LIMITS.title, `Keep the title to ${LIMITS.title} characters.`)),
  type: choice(JOB_TYPES, 'Choose the kind of role: a paid job, a volunteer role, an internship or a fellowship.'),
  category: choice(CATEGORIES, 'Choose the cause this role serves.'),
  // A draft may have none; publishing needs one.
  sdgs: sdgList({ min: 0, max: ROLE_SDGS_MAX, tooMany: `Pick up to ${ROLE_SDGS_MAX} goals.` }),
  summary: line('Summary', LIMITS.summary, `Keep the summary to ${LIMITS.summary} characters.`),
  description: itemList('Description', {
    max: LIMITS.listItems,
    length: LIMITS.itemLength,
    each: 'paragraph',
    many: 'paragraphs',
  }),
  responsibilities: itemList('Responsibilities', {
    max: LIMITS.listItems,
    length: LIMITS.itemLength,
    each: 'responsibility',
    many: 'responsibilities',
  }),
  requirements: itemList('Requirements', {
    max: LIMITS.listItems,
    length: LIMITS.itemLength,
    each: 'requirement',
    many: 'requirements',
  }),
  skills: itemList('Skills', { max: LIMITS.skills, length: LIMITS.skillLength, each: 'skill', many: 'skills' }),
  benefits: itemList('Benefits', { max: LIMITS.listItems, length: LIMITS.itemLength, each: 'benefit', many: 'benefits' }),
  mode: choice(WORK_MODES, 'Choose where the work happens: on-site, hybrid or remote.'),
  location: z
    .strictObject({
      city: line('City', CITY_MAX_LENGTH, `Keep the city to ${CITY_MAX_LENGTH} characters.`).default(''),
      state: choice(INDIAN_STATES, 'Pick a state or union territory of India from the list.').default(null),
    })
    .nullable(),
  commitment: choice(COMMITMENTS, `Choose the commitment: ${COMMITMENTS.join(', ')}.`),
  hoursPerWeek: wholeIn('Hours a week', 1, LIMITS.hoursPerWeekMax),
  openings: wholeIn('Openings', 1, LIMITS.openingsMax),
  deadline: text('Closing date')
    .refine(isCalendarDate, 'Enter the closing date as a date, such as 2027-01-25.')
    .transform(endOfIstDay)
    .nullable(),
  pay: z
    .strictObject({
      min: rupees('Minimum pay'),
      max: rupees('Maximum pay'),
      period: z.enum(PAY_PERIODS, { error: 'Pay is a month or a year.' }).default('month'),
    })
    .nullable(),
  // Only an internship, or a fellowship, has its terms; null takes them off.
  internship: internship.nullable(),
  fellowship: fellowship.nullable(),
  requiresCv: z.boolean({ error: 'requiresCv must be true or false.' }),
  // Checked as an email address on publish; a draft may hold one half typed.
  applyEmail: text('Apply email')
    .transform((value) => value.trim().toLowerCase())
    .pipe(z.string().max(EMAIL_MAX_LENGTH, 'This email address is too long.'))
    .nullable(),
  questions: z
    .array(question, { error: 'Questions must be a list.' })
    .max(LIMITS.questions, `Ask up to ${LIMITS.questions} questions.`)
    .refine((list) => new Set(list.map((entry) => entry.id)).size === list.length, 'Each question needs its own id.'),
}

/** PATCH /api/v1/orgs/:orgId/opportunities/:id: any of the role's fields; null clears one. */
export const roleBody = z.strictObject(
  Object.fromEntries(Object.entries(roleFields).map(([name, schema]) => [name, schema.optional()])),
)

/** POST /api/v1/orgs/:orgId/opportunities: a new draft, which needs a title from the start. */
export const newRoleBody = roleBody.extend({ title: roleFields.title })
