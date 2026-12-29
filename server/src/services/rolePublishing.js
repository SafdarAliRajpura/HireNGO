import { z } from 'zod'
import { FELLOWSHIP_LIMITS } from '../constants/fellowships.js'
import { ROLE_LIMITS } from '../constants/jobOptions.js'
import { endOfIstDay, istDateOf, istDaysAhead } from '../utils/istDate.js'

// What a role needs before it goes live (docs/MVP_SPEC.md, B6 and N-07). A draft may be saved
// without any of it; publishing, and saving changes to a published role, may not.

const { deadlineMinDays, deadlineMaxDays, optionsMin } = ROLE_LIMITS

const isEmail = (value) => z.email().safeParse(value).success

/**
 * { field: message } for each thing the role still needs, with the same dotted names the wizard's
 * fields use ("location.city", "questions.2.prompt"). Empty when the role may go live.
 * checkDeadline is false when a published role is saved without moving its closing date, which
 * may by then be less than a day away.
 */
export function publishProblems(role, { checkDeadline = true, now = new Date() } = {}) {
  const fields = {}
  const need = (field, message) => {
    fields[field] ??= message
  }

  if (!role.title) need('title', 'Give the role a title.')
  if (!role.type) need('type', 'Choose the kind of role: a paid job, a volunteer role, an internship or a fellowship.')
  if (!role.category) need('category', 'Choose the cause this role serves.')
  if (!role.sdgs?.length) need('sdgs', 'Pick at least one UN goal the role works towards.')
  if (!role.summary) need('summary', 'Write a one-line summary.')
  if (!role.responsibilities?.length) need('responsibilities', 'Add at least one responsibility.')

  if (!role.mode) need('mode', 'Choose where the work happens.')
  if (role.mode && role.mode !== 'remote') {
    if (!role.location?.city) need('location.city', 'Enter the city.')
    if (!role.location?.state) need('location.state', 'Pick the state.')
  }
  if (!role.commitment) need('commitment', 'Choose the commitment.')
  if (role.openings == null) need('openings', 'Say how many people you need.')

  if (!role.deadline) {
    need('deadline', 'Set a closing date.')
  } else if (checkDeadline) {
    const days = istDaysAhead(role.deadline, now)
    if (days < deadlineMinDays || days > deadlineMaxDays) {
      need('deadline', `The closing date must be ${deadlineMinDays} to ${deadlineMaxDays} days from today.`)
    }
  }

  if (role.type === 'job') {
    if (role.pay?.min == null) need('pay.min', 'Enter the pay, in rupees.')
    else if (role.pay.min <= 0) need('pay.min', 'Pay must be more than ₹0. For an unpaid role, choose volunteer.')
    else if (role.pay.max != null && role.pay.max < role.pay.min) {
      need('pay.max', 'The top of the range cannot be less than the bottom.')
    }
  }
  if (role.type === 'volunteer' && role.pay) need('pay', 'A volunteer role has no pay.')
  if (role.type === 'internship') {
    const terms = role.internship ?? {}
    if (role.pay) need('pay', 'An internship has a stipend, not pay.')
    if (terms.paid == null) need('internship.paid', 'Say whether the internship pays a stipend.')
    else if (terms.paid && terms.stipend == null) need('internship.stipend', 'Enter the monthly stipend, in rupees.')
    if (!terms.duration) need('internship.duration', 'Say how long the internship lasts.')
  }
  if (role.type === 'fellowship') {
    const terms = role.fellowship ?? {}
    const { monthsMin, monthsMax, startMaxDays } = FELLOWSHIP_LIMITS
    if (role.pay) need('pay', 'A fellowship has a stipend, not pay.')
    if (terms.stipend == null) need('fellowship.stipend', 'Enter the monthly stipend, in rupees.')
    if (!terms.months) need('fellowship.months', `Say how many months the fellowship lasts, from ${monthsMin} to ${monthsMax}.`)
    // The cohort starts once applications have closed, and within a year.
    if (!terms.startDate) need('fellowship.startDate', 'Set the date the cohort starts.')
    else if (role.deadline && terms.startDate < istDateOf(role.deadline)) {
      need('fellowship.startDate', 'The cohort must start on or after the closing date.')
    } else if (istDaysAhead(endOfIstDay(terms.startDate), now) > startMaxDays) {
      need('fellowship.startDate', 'The cohort must start within a year from today.')
    }
    if (!terms.openTo?.length) need('fellowship.openTo', 'Say who can apply.')
  }

  if (!role.applyEmail) need('applyEmail', 'Enter the email address applications go to.')
  else if (!isEmail(role.applyEmail)) need('applyEmail', 'Enter an email address such as jobs@example.org.')

  for (const [index, entry] of (role.questions ?? []).entries()) {
    if (!entry.prompt) need(`questions.${index}.prompt`, 'Write the question, or remove it.')
    if (entry.kind === 'choice' && entry.options.length < optionsMin) {
      need(`questions.${index}.options`, `Give at least ${optionsMin} choices.`)
    }
  }
  return fields
}
