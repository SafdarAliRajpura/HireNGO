import { describe, expect, it } from 'vitest'
import { roleWizard } from '../data/roleWizard.js'
import { ApiError } from './api.js'
import {
  addDays,
  bodyFrom,
  changeForm,
  daysBetween,
  emptyForm,
  firstStepWith,
  formErrors,
  formFrom,
  indianDateOf,
  isCalendarDate,
  newQuestion,
  orderedProblems,
  previewRole,
  saveProblem,
  stepOfField,
  validateAll,
  validateStep,
  wholeNumber,
  withKind,
} from './roleWizard.js'

const errors = roleWizard.errors
const TODAY = '2027-01-10'

// A paid role with everything it needs, as the form holds it.
function ready(fields = {}) {
  return {
    ...emptyForm(TODAY),
    type: 'job',
    title: 'Programme Coordinator',
    category: 'education',
    sdgs: [4],
    summary: 'Run three evening learning centres in Pune.',
    description: 'We teach first-generation learners.\n\nAfter school, five days a week.',
    responsibilities: 'Plan the weekly lessons\nTrain the volunteer tutors',
    mode: 'on-site',
    city: 'Pune',
    state: 'Maharashtra',
    commitment: 'full-time',
    payMin: '25,000',
    payMax: '32000',
    applyEmail: 'Jobs@SevaShiksha.org ',
    ...fields,
  }
}

describe('dates', () => {
  it('reads a day in India, and counts days between dates', () => {
    expect(indianDateOf(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01')
    expect(addDays('2027-01-25', 7)).toBe('2027-02-01')
    expect(daysBetween('2027-01-10', '2027-04-10')).toBe(90)
    expect(isCalendarDate('2027-02-28')).toBe(true)
    expect(isCalendarDate('2027-02-30')).toBe(false)
    expect(isCalendarDate('25/01/2027')).toBe(false)
  })
})

describe('the form', () => {
  it('starts with one opening and a closing date a month away', () => {
    expect(emptyForm(TODAY)).toMatchObject({ openings: '1', deadline: '2027-02-09', requiresCv: false, questions: [] })
  })

  it('starts with up to three of the organization’s UN goals, lowest first', () => {
    expect(emptyForm(TODAY).sdgs).toEqual([])
    expect(emptyForm(TODAY, [16, 4]).sdgs).toEqual([4, 16])
    expect(emptyForm(TODAY, [13, 1, 5, 15, 8]).sdgs).toEqual([1, 5, 8])
  })

  it('asks for a CV on paid jobs until the box is ticked or unticked by hand', () => {
    let form = changeForm(emptyForm(TODAY), 'type', 'job')
    expect(form.requiresCv).toBe(true)
    form = changeForm(form, 'type', 'volunteer')
    expect(form.requiresCv).toBe(false)
    form = changeForm(form, 'requiresCv', true)
    form = changeForm(form, 'type', 'volunteer')
    expect(form.requiresCv).toBe(true)
  })

  it('reads whole numbers as people type them', () => {
    expect(wholeNumber('25,000')).toBe(25000)
    expect(wholeNumber(' ₹ 1,20,000 ')).toBe(120000)
    expect(wholeNumber('12.5')).toBeNull()
    expect(wholeNumber('')).toBeNull()
  })
})

describe('the body sent to the API', () => {
  it('splits the lists, tidies the text and leaves empty fields null', () => {
    const body = bodyFrom(ready({ requirements: '  Two years teaching \n\n  Marathi  ', hoursPerWeek: '' }))
    expect(body).toMatchObject({
      title: 'Programme Coordinator',
      description: ['We teach first-generation learners.', 'After school, five days a week.'],
      responsibilities: ['Plan the weekly lessons', 'Train the volunteer tutors'],
      requirements: ['Two years teaching', 'Marathi'],
      benefits: [],
      location: { city: 'Pune', state: 'Maharashtra' },
      hoursPerWeek: null,
      openings: 1,
      deadline: '2027-02-09',
      pay: { min: 25000, max: 32000, period: 'month' },
      applyEmail: 'jobs@sevashiksha.org',
      sdgs: [4],
    })
    expect(bodyFrom(emptyForm(TODAY))).toMatchObject({ type: null, category: null, sdgs: [], mode: null, pay: null, applyEmail: null })
  })

  it('sends no place for remote work and no pay for volunteer roles', () => {
    const body = bodyFrom(ready({ mode: 'remote', type: 'volunteer' }))
    expect(body.location).toBeNull()
    expect(body.pay).toBeNull()
  })

  it('sends only what each kind of question uses', () => {
    const text = { ...newQuestion('text'), prompt: ' Why  us? ', options: ['x'], preferred: 'x' }
    const choice = { ...newQuestion('choice'), prompt: 'Shift?', options: ['Morning ', '', 'Evening'], preferred: 'Evening' }
    const [first, second] = bodyFrom(ready({ questions: [text, choice] })).questions
    expect(first).toMatchObject({ prompt: 'Why us?', options: [], preferred: null })
    expect(second).toMatchObject({ options: ['Morning', 'Evening'], preferred: 'Evening' })
    expect(text.id).toMatch(/^q-[a-z0-9]{8}$/)
  })

  it('gives back the same body for a role it was loaded from', () => {
    const body = bodyFrom(ready({ questions: [{ ...newQuestion('yesno'), prompt: 'Evenings?', preferred: 'yes' }] }))
    const role = { id: 'r1', status: 'draft', ...body }
    expect(bodyFrom(formFrom(role))).toEqual(body)
  })

  it('sends an internship its terms and no pay, and other roles no terms', () => {
    const intern = ready({
      type: 'internship',
      internPaid: 'paid',
      stipend: '8,000',
      duration: '6',
      durationUnit: 'weeks',
      credit: true,
      credits: '4',
    })
    expect(bodyFrom(intern)).toMatchObject({
      pay: null,
      internship: { paid: true, stipend: 8000, credit: true, credits: 4, duration: 6, durationUnit: 'weeks' },
    })
    expect(bodyFrom({ ...intern, internPaid: 'unpaid', credit: false }).internship).toEqual({
      paid: false,
      stipend: null,
      credit: false,
      credits: null,
      duration: 6,
      durationUnit: 'weeks',
    })
    expect(bodyFrom({ ...intern, internPaid: '' }).internship.paid).toBeNull()
    expect(bodyFrom(ready()).internship).toBeNull()
  })

  it('sends a fellowship its terms and no pay, and other roles no fellowship terms', () => {
    const fellow = ready({
      type: 'fellowship',
      fellowStipend: '22,000',
      fellowMonths: '18',
      cohortStart: '2027-04-01',
      openTo: ['graduates', 'professionals'],
    })
    expect(bodyFrom(fellow)).toMatchObject({
      pay: null,
      internship: null,
      fellowship: { stipend: 22000, months: 18, startDate: '2027-04-01', openTo: ['graduates', 'professionals'] },
    })
    expect(bodyFrom({ ...fellow, cohortStart: '2027-02-30', fellowMonths: '' }).fellowship).toMatchObject({
      months: null,
      startDate: null,
    })
    expect(bodyFrom(ready()).fellowship).toBeNull()
    const body = bodyFrom(fellow)
    expect(bodyFrom(formFrom({ id: 'r3', status: 'draft', ...body }))).toEqual(body)
  })

  it('asks a fellowship for a CV until the NGO chooses', () => {
    expect(changeForm(emptyForm(TODAY), 'type', 'fellowship').requiresCv).toBe(true)
    expect(changeForm(emptyForm(TODAY), 'type', 'internship').requiresCv).toBe(false)
    const chosen = changeForm(emptyForm(TODAY), 'requiresCv', false)
    expect(changeForm(chosen, 'type', 'fellowship').requiresCv).toBe(false)
  })

  it('gives back the same terms for an internship it was loaded from', () => {
    const body = bodyFrom(ready({ type: 'internship', internPaid: 'unpaid', duration: '3', credit: true, credits: '' }))
    expect(bodyFrom(formFrom({ id: 'r2', status: 'draft', ...body }))).toEqual(body)
    expect(formFrom({ internship: { paid: true, stipend: 9000, duration: 2, durationUnit: 'months' } })).toMatchObject({
      internPaid: 'paid',
      stipend: '9000',
      duration: '2',
      durationUnit: 'months',
      credit: false,
      credits: '',
    })
  })

  it('keeps two choices when a question becomes a choice question, and drops its preferred answer', () => {
    const question = withKind({ ...newQuestion('yesno'), preferred: 'yes' }, 'choice')
    expect(question).toMatchObject({ kind: 'choice', options: ['', ''], preferred: '' })
  })
})

describe('checking a step', () => {
  it('asks for the basics', () => {
    expect(validateStep('basics', emptyForm(TODAY), { today: TODAY })).toEqual({
      type: errors.type,
      title: errors.title,
      category: errors.category,
      sdgs: errors.sdgs,
      summary: errors.summary,
    })
    expect(validateStep('basics', ready({ title: 'x'.repeat(121) }), { today: TODAY })).toEqual({ title: errors.titleTooLong(120) })
    expect(validateStep('basics', emptyForm(TODAY, [4]), { today: TODAY }).sdgs).toBeUndefined()
  })

  it('needs a responsibility and keeps lists to size', () => {
    expect(validateStep('details', ready({ responsibilities: ' \n ' }), { today: TODAY })).toEqual({
      responsibilities: errors.responsibilities,
    })
    const tooMany = Array.from({ length: 21 }, (_, n) => `Line ${n}`).join('\n')
    expect(validateStep('details', ready({ requirements: tooMany }), { today: TODAY })).toEqual({ requirements: errors.tooManyItems(20) })
  })

  it('checks the place, numbers, closing date, pay and apply email', () => {
    expect(validateStep('logistics', ready(), { today: TODAY })).toEqual({})
    const problems = validateStep(
      'logistics',
      ready({ city: '', state: '', hoursPerWeek: '61', openings: '0', deadline: '2027-04-11', payMax: '20000', applyEmail: 'jobs@' }),
      { today: TODAY },
    )
    expect(problems).toEqual({
      city: errors.city,
      state: errors.state,
      hoursPerWeek: errors.hoursPerWeek(60),
      openings: errors.openings(100),
      deadline: errors.deadlineRange(1, 90),
      payMax: errors.payMax,
      applyEmail: errors.applyEmailFormat,
    })
    expect(validateStep('logistics', ready({ deadline: TODAY }), { today: TODAY }).deadline).toBe(errors.deadlineRange(1, 90))
    expect(validateStep('logistics', ready({ payMin: '0' }), { today: TODAY }).payMin).toBe(errors.payZero)
    expect(validateStep('logistics', ready({ type: 'volunteer', payMin: '' }), { today: TODAY })).toEqual({})
    expect(validateStep('logistics', ready({ mode: 'remote', city: '', state: '' }), { today: TODAY })).toEqual({})
  })

  it('checks an internship’s stipend, length and credits', () => {
    const intern = (fields) => validateStep('logistics', ready({ type: 'internship', ...fields }), { today: TODAY })
    expect(intern({})).toMatchObject({ internPaid: errors.internPaid, duration: errors.duration(52, 12) })
    expect(intern({})).not.toHaveProperty('payMin')
    expect(intern({ internPaid: 'paid', duration: '3' })).toEqual({ stipend: errors.stipend })
    expect(intern({ internPaid: 'paid', stipend: '0', duration: '3' })).toEqual({ stipend: errors.stipendZero })
    expect(intern({ internPaid: 'paid', stipend: 'lots', duration: '3' })).toEqual({ stipend: errors.rupees })
    expect(intern({ internPaid: 'unpaid', duration: '13' })).toEqual({ duration: errors.duration(52, 12) })
    expect(intern({ internPaid: 'unpaid', duration: '13', durationUnit: 'weeks' })).toEqual({})
    expect(intern({ internPaid: 'unpaid', duration: '53', durationUnit: 'weeks' })).toEqual({ duration: errors.duration(52, 12) })
    expect(intern({ internPaid: 'unpaid', duration: '2', credit: true, credits: '' })).toEqual({})
    expect(intern({ internPaid: 'unpaid', duration: '2', credit: true, credits: '31' })).toEqual({ credits: errors.credits(30) })
  })

  it('checks a fellowship’s stipend, length, cohort start and who can apply', () => {
    // The closing date is 30 days from TODAY: 2027-02-09.
    const fellow = (fields) =>
      validateStep(
        'logistics',
        ready({
          type: 'fellowship',
          fellowStipend: '20000',
          fellowMonths: '12',
          cohortStart: '2027-03-01',
          openTo: ['graduates'],
          ...fields,
        }),
        { today: TODAY },
      )
    expect(fellow({})).toEqual({})
    expect(fellow({ fellowStipend: '', fellowMonths: '', cohortStart: '', openTo: [] })).toEqual({
      fellowStipend: errors.fellowStipend,
      fellowMonths: errors.fellowMonths(6, 24),
      cohortStart: errors.cohortStart,
      openTo: errors.openTo,
    })
    expect(fellow({ fellowStipend: '0' })).toEqual({ fellowStipend: errors.fellowStipendZero })
    expect(fellow({ fellowStipend: 'lots' })).toEqual({ fellowStipend: errors.rupees })
    expect(fellow({ fellowMonths: '5' })).toEqual({ fellowMonths: errors.fellowMonths(6, 24) })
    expect(fellow({ fellowMonths: '25' })).toEqual({ fellowMonths: errors.fellowMonths(6, 24) })
    expect(fellow({ cohortStart: '2027-02-08' })).toEqual({ cohortStart: errors.cohortStartEarly })
    expect(fellow({ cohortStart: '2027-02-09' })).toEqual({})
    expect(fellow({ cohortStart: '2028-01-11' })).toEqual({ cohortStart: errors.cohortStartLate })
    expect(fellow({ cohortStart: '2028-01-10' })).toEqual({})
    expect(fellow({})).not.toHaveProperty('payMin')
  })

  it('needs each question written, and two different choices', () => {
    const blank = newQuestion('text')
    const choice = { ...newQuestion('choice'), prompt: 'Shift?', options: ['Morning', 'morning'] }
    expect(validateStep('questions', ready({ questions: [blank, choice] }), { today: TODAY })).toEqual({
      [`questions.${blank.id}.prompt`]: errors.prompt,
      [`questions.${choice.id}.options`]: errors.optionsRepeated,
    })
  })

  it('checks every step before publishing', () => {
    expect(validateAll(ready(), { today: TODAY })).toEqual({})
    expect(Object.keys(validateAll(emptyForm(TODAY), { today: TODAY }))).toEqual([
      'type',
      'title',
      'category',
      'sdgs',
      'summary',
      'responsibilities',
      'mode',
      'commitment',
      'applyEmail',
    ])
  })
})

describe('problems from the server', () => {
  it('names them as the form does, and finds their step', () => {
    const question = { ...newQuestion('choice'), prompt: 'Shift?' }
    const form = ready({ questions: [question] })
    const problems = formErrors(
      {
        'location.city': 'Enter the city.',
        'pay.max': 'Too low.',
        'responsibilities.3': 'Too long.',
        'questions.0.options': 'Give at least 2 choices.',
        applyEmail: 'Enter an email address.',
      },
      form,
    )
    expect(problems).toEqual({
      city: 'Enter the city.',
      payMax: 'Too low.',
      responsibilities: 'Too long.',
      [`questions.${question.id}.options`]: 'Give at least 2 choices.',
      applyEmail: 'Enter an email address.',
    })
    expect(stepOfField('city')).toBe(2)
    expect(stepOfField(`questions.${question.id}.options`)).toBe(3)
    expect(firstStepWith(problems)).toBe(1)
    expect(orderedProblems(problems, form).map(([field]) => field)).toEqual([
      'responsibilities',
      'city',
      'payMax',
      'applyEmail',
      `questions.${question.id}.options`,
    ])
  })

  it('names an internship’s terms as the form does, on the logistics step', () => {
    const fields = { 'internship.paid': 'a', 'internship.stipend': 'b', 'internship.duration': 'c', 'internship.credits': 'd' }
    const problems = formErrors(fields, ready())
    expect(problems).toEqual({ internPaid: 'a', stipend: 'b', duration: 'c', credits: 'd' })
    expect(firstStepWith(problems)).toBe(2)
  })

  it('names a fellowship’s terms as the form does, on the logistics step', () => {
    const fields = {
      'fellowship.stipend': 'a',
      'fellowship.months': 'b',
      'fellowship.startDate': 'c',
      'fellowship.openTo.0': 'd',
    }
    const problems = formErrors(fields, ready())
    expect(problems).toEqual({ fellowStipend: 'a', fellowMonths: 'b', cohortStart: 'c', openTo: 'd' })
    expect(firstStepWith(problems)).toBe(2)
  })

  it('says why a draft did not save', () => {
    const refused = new ApiError('Some details need fixing.', 400, {
      code: 'VALIDATION_FAILED',
      fields: { hoursPerWeek: 'Hours a week must be a whole number from 1 to 60.' },
    })
    expect(saveProblem(refused)).toBe('Hours a week must be a whole number from 1 to 60.')
    expect(saveProblem(new ApiError('Could not reach the server.', 0))).not.toBe('Could not reach the server.')
  })
})

describe('the preview', () => {
  it('shows the role open, closing at the end of its day in India, at the organization', () => {
    const now = new Date('2027-01-10T06:00:00Z')
    const job = previewRole(ready({ payMin: '' }), { role: null, org: { name: 'Seva Shiksha Trust' }, now })
    expect(job).toMatchObject({
      status: 'open',
      pay: null,
      openings: 1,
      deadline: '2027-02-09T18:29:59.999Z',
      publishedAt: now.toISOString(),
      organization: { name: 'Seva Shiksha Trust' },
    })
  })
})
