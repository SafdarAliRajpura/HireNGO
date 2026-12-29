import { FELLOWSHIP_LIMITS } from '../data/fellowships.js'
import { INTERNSHIP_LIMITS } from '../data/internships.js'
import { roleWizard } from '../data/roleWizard.js'
import { getJson, sendJson } from './api.js'
import { roleFailure, rolesApi } from './orgOpportunities.js'
import { ROLE_SDGS_MAX, sortSdgs } from './sdgs.js'

// The posting wizard (docs/MVP_SPEC.md, B6): the form it keeps, the body it sends, the checks it
// runs before moving on or publishing, and its requests. The server has the final say; these
// limits match server/src/constants/jobOptions.js (ROLE_LIMITS).

export const ROLE_LIMITS = {
  title: 120,
  summary: 240,
  listItems: 20,
  itemLength: 1000,
  skills: 15,
  skillLength: 60,
  city: 80,
  openingsMax: 100,
  hoursPerWeekMax: 60,
  payMax: 10_000_000,
  deadlineMinDays: 1,
  deadlineMaxDays: 90,
  questions: 5,
  promptLength: 200,
  optionsMin: 2,
  optionsMax: 6,
  optionLength: 80,
}

// A new role closes this many days from today unless the NGO picks another date.
export const DEFAULT_DEADLINE_DAYS = 30
// A draft saves this long after the last change, and on every step change.
export const AUTOSAVE_MS = 2500

export const WIZARD_STEPS = ['basics', 'details', 'logistics', 'questions', 'preview']
export const QUESTION_KINDS = ['text', 'yesno', 'choice']
// Statuses a role can be edited in; a draft saves as it goes, the others on "Save changes".
export const EDITABLE_STATUSES = ['draft', 'open', 'paused']

const errors = roleWizard.errors
const DAY_MS = 24 * 60 * 60 * 1000
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LIST_FIELDS = ['description', 'responsibilities', 'requirements', 'benefits']

// The form's fields on each step, in page order: the error summary follows it.
const STEP_FIELDS = {
  basics: ['type', 'title', 'category', 'sdgs', 'summary'],
  details: ['description', 'responsibilities', 'requirements', 'skills', 'benefits'],
  logistics: [
    'mode',
    'city',
    'state',
    'commitment',
    'hoursPerWeek',
    'openings',
    'deadline',
    'payMin',
    'payMax',
    'payPeriod',
    'internPaid',
    'stipend',
    'duration',
    'durationUnit',
    'credit',
    'credits',
    'fellowStipend',
    'fellowMonths',
    'cohortStart',
    'openTo',
    'requiresCv',
    'applyEmail',
  ],
  questions: ['questions'],
  preview: [],
}

// Dates

const indiaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today, or the date given, in India as "2027-01-25". Closing dates are days in India. */
export const indianDateOf = (date = new Date()) => indiaDate.format(date)

/** True for a real calendar date written as YYYY-MM-DD. */
export function isCalendarDate(text) {
  const match = DATE_PATTERN.exec(text ?? '')
  if (!match) return false
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

const utcDay = (text) => {
  const [year, month, day] = text.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

/** "2027-01-25" plus 7 days gives "2027-02-01". */
export const addDays = (text, days) => new Date(utcDay(text) + days * DAY_MS).toISOString().slice(0, 10)

/** Whole days from one date to another, both YYYY-MM-DD. */
export const daysBetween = (from, to) => Math.round((utcDay(to) - utcDay(from)) / DAY_MS)

/** The last moment of the day in India, when a role closing that day stops taking applications. */
export const endOfIndianDay = (text) => new Date(`${text}T23:59:59.999+05:30`)

// The form

// Inner spaces collapse to one.
const tidy = (text) => (text ?? '').trim().replace(/\s+/g, ' ')
const linesOf = (text) => text.split('\n').map(tidy).filter(Boolean)
const paragraphsOf = (text) => text.split(/\n\s*\n/).map(tidy).filter(Boolean)
const numberText = (value) => (value == null ? '' : String(value))

/** A whole number from what was typed ("25,000" and "₹ 25000" both give 25000), or null. */
export function wholeNumber(text) {
  const digits = (text ?? '').replace(/[₹,\s]/g, '')
  return /^\d{1,9}$/.test(digits) ? Number(digits) : null
}

/** Eight letters and digits for a question's id: q-x7k2p9ab. */
function randomPart() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => (byte % 36).toString(36)).join('')
}

/** A blank screening question. A choice question starts with two empty choices. */
export function newQuestion(kind = 'text') {
  return { id: `q-${randomPart()}`, kind, prompt: '', options: kind === 'choice' ? ['', ''] : [], required: false, preferred: '' }
}

/** The question as another kind: a choice question gets two empty choices if it had none. */
export function withKind(question, kind) {
  const options = kind === 'choice' && question.options.length === 0 ? ['', ''] : question.options
  return { ...question, kind, options, preferred: '' }
}

/**
 * The form for a new role: everything empty but one opening, a closing date 30 days from today
 * and the organization's UN goals (up to 3). cvChosen turns true once the NGO ticks or unticks
 * the CV box; until then the box follows the role's type (on for paid jobs and fellowships, off
 * for the others). An internship's terms: internPaid is '', 'paid' or 'unpaid'; its length is in
 * months unless the NGO picks weeks. A fellowship's: its stipend, months, cohortStart (YYYY-MM-DD)
 * and openTo, the ids of who can apply.
 */
export function emptyForm(today, orgSdgs = []) {
  return {
    type: '',
    title: '',
    category: '',
    sdgs: sortSdgs(orgSdgs).slice(0, ROLE_SDGS_MAX),
    summary: '',
    description: '',
    responsibilities: '',
    requirements: '',
    skills: [],
    benefits: '',
    mode: '',
    city: '',
    state: '',
    commitment: '',
    hoursPerWeek: '',
    openings: '1',
    deadline: addDays(today, DEFAULT_DEADLINE_DAYS),
    payMin: '',
    payMax: '',
    payPeriod: 'month',
    internPaid: '',
    stipend: '',
    duration: '',
    durationUnit: 'months',
    credit: false,
    credits: '',
    fellowStipend: '',
    fellowMonths: '',
    cohortStart: '',
    openTo: [],
    requiresCv: false,
    cvChosen: false,
    applyEmail: '',
    questions: [],
  }
}

/** The internship fields of the form, from a role's terms (or none). */
function internshipFormFrom(terms) {
  let internPaid = ''
  if (terms?.paid === true) internPaid = 'paid'
  else if (terms?.paid === false) internPaid = 'unpaid'
  return {
    internPaid,
    stipend: numberText(terms?.stipend),
    duration: numberText(terms?.duration),
    durationUnit: terms?.durationUnit ?? 'months',
    credit: Boolean(terms?.credit),
    credits: numberText(terms?.credits),
  }
}

/** The fellowship fields of the form, from a role's terms (or none). */
function fellowshipFormFrom(terms) {
  return {
    fellowStipend: numberText(terms?.stipend),
    fellowMonths: numberText(terms?.months),
    cohortStart: terms?.startDate ?? '',
    openTo: terms?.openTo ?? [],
  }
}

/** The form for a saved role (the API's editable view). */
export function formFrom(role) {
  return {
    type: role.type ?? '',
    title: role.title ?? '',
    category: role.category ?? '',
    sdgs: sortSdgs(role.sdgs ?? []),
    summary: role.summary ?? '',
    description: (role.description ?? []).join('\n\n'),
    responsibilities: (role.responsibilities ?? []).join('\n'),
    requirements: (role.requirements ?? []).join('\n'),
    skills: role.skills ?? [],
    benefits: (role.benefits ?? []).join('\n'),
    mode: role.mode ?? '',
    city: role.location?.city ?? '',
    state: role.location?.state ?? '',
    commitment: role.commitment ?? '',
    hoursPerWeek: numberText(role.hoursPerWeek),
    openings: numberText(role.openings),
    deadline: role.deadline ?? '',
    payMin: numberText(role.pay?.min),
    payMax: numberText(role.pay?.max),
    payPeriod: role.pay?.period ?? 'month',
    ...internshipFormFrom(role.internship),
    ...fellowshipFormFrom(role.fellowship),
    requiresCv: Boolean(role.requiresCv),
    cvChosen: true,
    applyEmail: role.applyEmail ?? '',
    questions: (role.questions ?? []).map((question) => ({
      ...question,
      options: question.kind === 'choice' ? [...question.options] : [],
      preferred: question.preferred ?? '',
    })),
  }
}

/** The form after one field changes, keeping the CV box in step with the type until it is chosen. */
export function changeForm(form, field, value) {
  const next = { ...form, [field]: value }
  if (field === 'type' && !form.cvChosen) next.requiresCv = value === 'job' || value === 'fellowship'
  if (field === 'requiresCv') next.cvChosen = true
  return next
}

/**
 * What the API gets (PATCH or POST /orgs/:orgId/opportunities): every field, with empty ones as
 * null. Description paragraphs are split at blank lines and the other lists at line breaks. Only a
 * paid job has pay, and only an internship or a fellowship its terms; a remote role has no place.
 */
export function bodyFrom(form) {
  return {
    title: tidy(form.title),
    type: form.type || null,
    category: form.category || null,
    sdgs: form.sdgs,
    summary: tidy(form.summary),
    description: paragraphsOf(form.description),
    responsibilities: linesOf(form.responsibilities),
    requirements: linesOf(form.requirements),
    skills: form.skills,
    benefits: linesOf(form.benefits),
    mode: form.mode || null,
    location: form.mode === 'remote' ? null : { city: tidy(form.city), state: form.state || null },
    commitment: form.commitment || null,
    hoursPerWeek: wholeNumber(form.hoursPerWeek),
    openings: wholeNumber(form.openings),
    deadline: isCalendarDate(form.deadline) ? form.deadline : null,
    pay:
      form.type === 'job'
        ? { min: wholeNumber(form.payMin), max: wholeNumber(form.payMax), period: form.payPeriod }
        : null,
    internship: form.type === 'internship' ? internshipBody(form) : null,
    fellowship: form.type === 'fellowship' ? fellowshipBody(form) : null,
    requiresCv: form.requiresCv,
    applyEmail: form.applyEmail.trim().toLowerCase() || null,
    questions: form.questions.map((question) => ({
      id: question.id,
      kind: question.kind,
      prompt: tidy(question.prompt),
      options: question.kind === 'choice' ? question.options.map(tidy).filter(Boolean) : [],
      required: question.required,
      preferred: question.kind === 'text' ? null : question.preferred || null,
    })),
  }
}

/** An internship's terms as the API takes them. The stipend goes only with paid, credits only with credit. */
function internshipBody(form) {
  const paid = form.internPaid === '' ? null : form.internPaid === 'paid'
  return {
    paid,
    stipend: paid ? wholeNumber(form.stipend) : null,
    credit: form.credit,
    credits: form.credit ? wholeNumber(form.credits) : null,
    duration: wholeNumber(form.duration),
    durationUnit: form.durationUnit,
  }
}

/** A fellowship's terms as the API takes them. */
function fellowshipBody(form) {
  return {
    stipend: wholeNumber(form.fellowStipend),
    months: wholeNumber(form.fellowMonths),
    startDate: isCalendarDate(form.cohortStart) ? form.cohortStart : null,
    openTo: form.openTo,
  }
}

// Checks

const tooLong = (text, max) => [...text].length > max

function checkList(problems, field, text, { max, length }) {
  const items = field === 'description' ? paragraphsOf(text) : linesOf(text)
  if (items.length > max) problems[field] = errors.tooManyItems(max)
  else if (items.some((item) => tooLong(item, length))) problems[field] = errors.itemTooLong(length)
}

function checkWhole(problems, field, text, { min, max, required, message }) {
  if (tidy(text) === '') {
    if (required) problems[field] = message
    return
  }
  const value = wholeNumber(text)
  if (value === null || value < min || value > max) problems[field] = message
}

/** An internship needs paid or unpaid, its stipend when paid and its length; credits are optional. */
function checkInternship(form, problems) {
  if (!form.internPaid) problems.internPaid = errors.internPaid
  else if (form.internPaid === 'paid') {
    const stipend = wholeNumber(form.stipend)
    if (tidy(form.stipend) === '') problems.stipend = errors.stipend
    else if (stipend === null || stipend > ROLE_LIMITS.payMax) problems.stipend = errors.rupees
    else if (stipend === 0) problems.stipend = errors.stipendZero
  }
  const { weeks, months } = INTERNSHIP_LIMITS
  const range = INTERNSHIP_LIMITS[form.durationUnit] ?? months
  checkWhole(problems, 'duration', form.duration, {
    min: range.min,
    max: range.max,
    required: true,
    message: errors.duration(weeks.max, months.max),
  })
  if (form.credit) {
    checkWhole(problems, 'credits', form.credits, {
      min: 1,
      max: INTERNSHIP_LIMITS.creditsMax,
      message: errors.credits(INTERNSHIP_LIMITS.creditsMax),
    })
  }
}

/**
 * A fellowship needs its stipend, 6 to 24 months, a cohort start on or after the closing date and
 * within a year from today, and at least one group who can apply.
 */
function checkFellowship(form, problems, today) {
  const stipend = wholeNumber(form.fellowStipend)
  if (tidy(form.fellowStipend) === '') problems.fellowStipend = errors.fellowStipend
  else if (stipend === null || stipend > ROLE_LIMITS.payMax) problems.fellowStipend = errors.rupees
  else if (stipend === 0) problems.fellowStipend = errors.fellowStipendZero
  const { monthsMin, monthsMax, startMaxDays } = FELLOWSHIP_LIMITS
  checkWhole(problems, 'fellowMonths', form.fellowMonths, {
    min: monthsMin,
    max: monthsMax,
    required: true,
    message: errors.fellowMonths(monthsMin, monthsMax),
  })
  if (!isCalendarDate(form.cohortStart)) problems.cohortStart = errors.cohortStart
  else if (isCalendarDate(form.deadline) && form.cohortStart < form.deadline) problems.cohortStart = errors.cohortStartEarly
  else if (daysBetween(today, form.cohortStart) > startMaxDays) problems.cohortStart = errors.cohortStartLate
  if (form.openTo.length === 0) problems.openTo = errors.openTo
}

const CHECKS = {
  basics(form, problems) {
    if (!form.type) problems.type = errors.type
    if (!tidy(form.title)) problems.title = errors.title
    else if (tooLong(tidy(form.title), ROLE_LIMITS.title)) problems.title = errors.titleTooLong(ROLE_LIMITS.title)
    if (!form.category) problems.category = errors.category
    if (form.sdgs.length === 0) problems.sdgs = errors.sdgs
    if (!tidy(form.summary)) problems.summary = errors.summary
    else if (tooLong(tidy(form.summary), ROLE_LIMITS.summary)) problems.summary = errors.summaryTooLong(ROLE_LIMITS.summary)
  },
  details(form, problems) {
    const limits = { max: ROLE_LIMITS.listItems, length: ROLE_LIMITS.itemLength }
    for (const field of LIST_FIELDS) checkList(problems, field, form[field], limits)
    if (!problems.responsibilities && linesOf(form.responsibilities).length === 0) {
      problems.responsibilities = errors.responsibilities
    }
    if (form.skills.length > ROLE_LIMITS.skills) problems.skills = errors.tooManySkills(ROLE_LIMITS.skills)
  },
  logistics(form, problems, { today }) {
    if (!form.mode) problems.mode = errors.mode
    if (form.mode && form.mode !== 'remote') {
      if (!tidy(form.city)) problems.city = errors.city
      else if (tooLong(tidy(form.city), ROLE_LIMITS.city)) problems.city = errors.cityTooLong(ROLE_LIMITS.city)
      if (!form.state) problems.state = errors.state
    }
    if (!form.commitment) problems.commitment = errors.commitment
    checkWhole(problems, 'hoursPerWeek', form.hoursPerWeek, {
      min: 1,
      max: ROLE_LIMITS.hoursPerWeekMax,
      message: errors.hoursPerWeek(ROLE_LIMITS.hoursPerWeekMax),
    })
    checkWhole(problems, 'openings', form.openings, {
      min: 1,
      max: ROLE_LIMITS.openingsMax,
      required: true,
      message: errors.openings(ROLE_LIMITS.openingsMax),
    })
    if (!isCalendarDate(form.deadline)) {
      problems.deadline = errors.deadline
    } else {
      const days = daysBetween(today, form.deadline)
      if (days < ROLE_LIMITS.deadlineMinDays || days > ROLE_LIMITS.deadlineMaxDays) {
        problems.deadline = errors.deadlineRange(ROLE_LIMITS.deadlineMinDays, ROLE_LIMITS.deadlineMaxDays)
      }
    }
    if (form.type === 'job') {
      const min = wholeNumber(form.payMin)
      const max = wholeNumber(form.payMax)
      if (tidy(form.payMin) === '') problems.payMin = errors.payMin
      else if (min === null || min > ROLE_LIMITS.payMax) problems.payMin = errors.rupees
      else if (min === 0) problems.payMin = errors.payZero
      if (tidy(form.payMax) !== '') {
        if (max === null || max > ROLE_LIMITS.payMax) problems.payMax = errors.rupees
        else if (min !== null && max < min) problems.payMax = errors.payMax
      }
    }
    if (form.type === 'internship') checkInternship(form, problems)
    if (form.type === 'fellowship') checkFellowship(form, problems, today)
    const email = form.applyEmail.trim()
    if (!email) problems.applyEmail = errors.applyEmail
    else if (!EMAIL_PATTERN.test(email) || email.length > 254) problems.applyEmail = errors.applyEmailFormat
  },
  questions(form, problems) {
    for (const question of form.questions) {
      const key = (part) => `questions.${question.id}.${part}`
      const prompt = tidy(question.prompt)
      if (!prompt) problems[key('prompt')] = errors.prompt
      else if (tooLong(prompt, ROLE_LIMITS.promptLength)) problems[key('prompt')] = errors.promptTooLong(ROLE_LIMITS.promptLength)
      if (question.kind !== 'choice') continue
      const options = question.options.map(tidy).filter(Boolean)
      const distinct = new Set(options.map((option) => option.toLowerCase()))
      if (options.length < ROLE_LIMITS.optionsMin) problems[key('options')] = errors.options(ROLE_LIMITS.optionsMin)
      else if (distinct.size < options.length) problems[key('options')] = errors.optionsRepeated
      else if (options.some((option) => tooLong(option, ROLE_LIMITS.optionLength))) {
        problems[key('options')] = errors.optionTooLong(ROLE_LIMITS.optionLength)
      }
    }
  },
  preview() {},
}

/** { field: message } for the step's fields: what must be fixed before moving on. */
export function validateStep(step, form, { today }) {
  const problems = {}
  CHECKS[step](form, problems, { today })
  return problems
}

/** Every step's problems: what must be fixed before the role can go live. */
export function validateAll(form, { today }) {
  return Object.assign({}, ...WIZARD_STEPS.map((step) => validateStep(step, form, { today })))
}

/** The step a problem belongs to, by the form's field names ("city", "questions.q-ab12.prompt"). */
export function stepOfField(field) {
  const name = field.split('.')[0]
  const index = WIZARD_STEPS.findIndex((step) => STEP_FIELDS[step].includes(name))
  return index === -1 ? 0 : index
}

/** The earliest step with a problem. */
export const firstStepWith = (problems) => Math.min(...Object.keys(problems).map(stepOfField))

// The server names fields as the API does; the form has its own names for a few.
const SERVER_FIELDS = {
  location: 'city',
  'location.city': 'city',
  'location.state': 'state',
  pay: 'payMin',
  'pay.min': 'payMin',
  'pay.max': 'payMax',
  'pay.period': 'payPeriod',
  internship: 'internPaid',
  'internship.paid': 'internPaid',
  'internship.stipend': 'stipend',
  'internship.credit': 'credit',
  'internship.credits': 'credits',
  'internship.duration': 'duration',
  'internship.durationUnit': 'durationUnit',
  fellowship: 'fellowStipend',
  'fellowship.stipend': 'fellowStipend',
  'fellowship.months': 'fellowMonths',
  'fellowship.startDate': 'cohortStart',
  'fellowship.openTo': 'openTo',
}

/** The server's field errors ({ "pay.min": "…", "questions.0.prompt": "…" }) by the form's names. */
export function formErrors(fields, form) {
  const problems = {}
  for (const [key, message] of Object.entries(fields ?? {})) {
    const parts = key.split('.')
    // A deeper name ("fellowship.openTo.0") goes to its field ("openTo").
    let name = SERVER_FIELDS[key] ?? SERVER_FIELDS[parts.slice(0, 2).join('.')] ?? parts[0]
    if (parts[0] === 'questions' && parts.length > 2) {
      const question = form.questions[Number(parts[1])]
      name = question ? `questions.${question.id}.${parts[2] === 'options' ? 'options' : 'prompt'}` : 'questions'
    }
    if (name === '_') continue
    problems[name] ??= message
  }
  return problems
}

/** Problems in page order: step by step, field by field, and the questions in their order. */
export function orderedProblems(problems, form) {
  const order = [
    ...WIZARD_STEPS.flatMap((step) => STEP_FIELDS[step]),
    ...form.questions.flatMap((question) => [`questions.${question.id}.prompt`, `questions.${question.id}.options`]),
  ]
  return Object.entries(problems).sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
}

// The preview

/**
 * The role as its public page would show it, made from the form: open, posted today, at the
 * organization's name. Fields left empty stay empty.
 */
export function previewRole(form, { role, org, now = new Date() }) {
  const body = bodyFrom(form)
  return {
    ...body,
    slug: role?.slug ?? '',
    pay: body.pay?.min != null ? body.pay : null,
    location: body.location?.city ? body.location : null,
    openings: body.openings ?? 1,
    deadline: (body.deadline ? endOfIndianDay(body.deadline) : now).toISOString(),
    publishedAt: (role?.publishedAt ? new Date(role.publishedAt) : now).toISOString(),
    status: 'open',
    organization: { name: org.name },
  }
}

const savedTime = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

/** "10:42 am": when a draft was last saved. */
export const formatSavedTime = (date) => savedTime.format(date)

/** Why a draft did not save (an ApiError): the first field's message, or the request's problem. */
export function saveProblem(error) {
  if (error.code === 'VALIDATION_FAILED' && error.fields) return Object.values(error.fields)[0] ?? error.message
  return roleFailure(error)
}

// Requests. Each returns { opportunity }; publishing returns { opportunity, counts }.

const roleApi = (orgId, id) => `${rolesApi(orgId)}/${id}`

export const getRole = (orgId, id, { signal } = {}) => getJson(roleApi(orgId, id), { signal })
export const createRole = (orgId, body) => sendJson(rolesApi(orgId), body)
export const saveRole = (orgId, id, body) => sendJson(roleApi(orgId, id), body, { method: 'PATCH' })
export const publishRole = (orgId, id) => sendJson(`${roleApi(orgId, id)}/publish`)
