import { describe, expect, it } from 'vitest'
import { ApiError } from './api.js'
import {
  cvProblem,
  educationRow,
  experienceRow,
  intentNames,
  languageNames,
  languageRow,
  linkRow,
  newestFirst,
  periodText,
  previewOf,
  sectionBody,
  sectionDraft,
  sectionFailure,
  sectionPath,
  sectionToOpen,
  validateSection,
} from './talentProfileEditor.js'

const NOW = new Date(2026, 11, 19)

const PROFILE = {
  name: 'Asha Rao',
  headline: 'Teacher',
  about: '',
  intents: ['volunteer'],
  causes: ['education'],
  skills: ['Teaching'],
  languages: [{ name: 'Marathi', level: 'native' }],
  availability: { hoursPerWeek: 8, modes: ['remote'] },
  location: { city: 'Pune', state: 'Maharashtra' },
  experience: [{ title: 'Tutor', organization: 'Pratham', start: '2016-06', end: '2018-03', current: false, summary: '' }],
  education: [],
  links: [],
  cv: null,
  completeness: 60,
  checklist: [],
  onboarded: true,
}

const role = (fields = {}) => ({
  ...experienceRow(),
  title: 'Tutor',
  organization: 'Pratham',
  startMonth: '6',
  startYear: '2016',
  endMonth: '3',
  endYear: '2018',
  ...fields,
})

describe('sectionPath and sectionToOpen', () => {
  it('links to a section and reads it back', () => {
    expect(sectionPath('cv')).toBe('/app/profile?edit=cv')
    expect(sectionToOpen('cv')).toBe('cv')
    expect(sectionToOpen('handle')).toBeNull()
    expect(sectionToOpen(null)).toBeNull()
  })
})

describe('drafts and bodies', () => {
  it('turns roles into rows and back, leaving blank rows out', () => {
    const draft = sectionDraft('experience', {
      ...PROFILE,
      experience: [...PROFILE.experience, { title: 'Coordinator', organization: 'Seva', start: '2021-04', end: null, current: true, summary: 'Ran camps.' }],
    })
    expect(draft.experience[0]).toMatchObject({ startMonth: '6', startYear: '2016', endMonth: '3', endYear: '2018', current: false })
    expect(draft.experience[1]).toMatchObject({ startMonth: '4', endMonth: '', endYear: '', current: true })

    draft.experience.push(experienceRow())
    expect(sectionBody('experience', draft)).toEqual({
      experience: [
        { title: 'Tutor', organization: 'Pratham', start: '2016-06', end: '2018-03', current: false, summary: '' },
        { title: 'Coordinator', organization: 'Seva', start: '2021-04', end: null, current: true, summary: 'Ran camps.' },
      ],
    })
  })

  it('sends a course year as a number, or null', () => {
    const body = sectionBody('education', {
      education: [
        { ...educationRow(), institution: 'DU', qualification: 'BA', year: ' 2016 ' },
        { ...educationRow(), institution: 'IGNOU', qualification: 'MA', year: '' },
        educationRow(),
      ],
    })
    expect(body.education).toEqual([
      { institution: 'DU', qualification: 'BA', year: 2016 },
      { institution: 'IGNOU', qualification: 'MA', year: null },
    ])
  })

  it('adds a skill still typed in the field, and sends languages', () => {
    const draft = sectionDraft('skills', PROFILE)
    draft.skillText = ' Data  entry '
    draft.languages.push({ ...languageRow(), name: 'English', level: 'fluent' }, languageRow())
    expect(sectionBody('skills', draft)).toEqual({
      skills: ['Teaching', 'Data entry'],
      languages: [
        { name: 'Marathi', level: 'native' },
        { name: 'English', level: 'fluent' },
      ],
    })
  })

  it('sends availability and location together', () => {
    const draft = { ...sectionDraft('availability', PROFILE), hours: ' 12 ' }
    expect(sectionBody('availability', draft)).toEqual({
      availability: { hoursPerWeek: 12, modes: ['remote'] },
      location: { city: 'Pune', state: 'Maharashtra' },
    })
    expect(sectionBody('availability', { ...draft, hours: '' }).availability.hoursPerWeek).toBeNull()
  })
})

describe('validateSection', () => {
  it('asks for a name and keeps the headline short', () => {
    expect(validateSection('basics', { name: '  ', headline: 'x'.repeat(121) })).toEqual({
      name: 'Enter your name.',
      headline: 'Keep the headline to 120 characters.',
    })
    expect(validateSection('basics', { name: 'Asha', headline: '' })).toEqual({})
  })

  it('checks each role, keyed by its row, and skips blank rows', () => {
    const rows = [
      experienceRow(),
      role({ title: '', startMonth: '', endYear: '18' }),
      role({ startYear: '2027', startMonth: '1' }),
      role({ endMonth: '5', endYear: '2016' }),
      role({ current: true, endMonth: '', endYear: '' }),
      role({ startYear: '1949' }),
      role({ endMonth: '', endYear: '' }),
    ]
    expect(validateSection('experience', { experience: rows }, NOW)).toEqual({
      'experience.1.title': 'Enter your role, such as Field coordinator.',
      'experience.1.start': 'Enter the month and year you started.',
      'experience.1.end': 'Enter the year as four digits, such as 2021.',
      'experience.2.start': 'This date cannot be in the future.',
      'experience.3.end': 'The end date cannot be before the start date.',
      'experience.5.start': 'Enter a date from 1950 on.',
      'experience.6.end': 'Enter the month and year it ended, or tick “I am still in this role”.',
    })
  })

  it('takes this month, and a role that started and ended in the same month', () => {
    const rows = [role({ startMonth: '12', startYear: '2026', current: true }), role({ startMonth: '3', endMonth: '3', startYear: '2018' })]
    expect(validateSection('experience', { experience: rows }, NOW)).toEqual({})
  })

  it('keeps course years from 1950 to seven years ahead', () => {
    const course = (year) => ({ ...educationRow(), institution: 'DU', qualification: 'BA', year })
    const rows = [course('1949'), course('2033'), course('2034'), course('20x6'), { ...educationRow(), year: '2010' }]
    expect(validateSection('education', { education: rows }, NOW)).toEqual({
      'education.0.year': 'Enter a year from 1950 to 2033.',
      'education.2.year': 'Enter a year from 1950 to 2033.',
      'education.3.year': 'Enter a year from 1950 to 2033.',
      'education.4.institution': 'Enter the school, college or institute.',
      'education.4.qualification': 'Enter what you studied, such as BA in Sociology.',
    })
  })

  it('checks languages and the typed skill', () => {
    const draft = {
      skills: ['Teaching'],
      skillText: 'teaching',
      languages: [
        { ...languageRow(), name: 'Hindi', level: 'native' },
        { ...languageRow(), name: ' hindi ', level: '' },
        { ...languageRow(), name: '', level: 'basic' },
      ],
    }
    expect(validateSection('skills', draft)).toEqual({
      'languages.1.name': 'This language is listed already.',
      'languages.1.level': 'Pick how well you speak it.',
      'languages.2.name': 'Enter the language, such as Hindi.',
      skill: 'That skill is already on your list.',
    })
  })

  it('checks each link’s label and address', () => {
    const rows = [
      { ...linkRow(), label: 'Portfolio', url: 'ashateaches.in' },
      { ...linkRow(), label: 'Blog', url: '' },
      { ...linkRow(), label: 'X', url: 'not a site' },
    ]
    expect(validateSection('links', { links: rows })).toEqual({
      'links.1.url': 'Enter the link’s address.',
      'links.2.label': 'Name the link, such as Portfolio.',
      'links.2.url': 'Enter a web address, such as https://myportfolio.in.',
    })
  })

  it('checks hours with onboarding’s rule', () => {
    expect(validateSection('availability', { hours: '61', modes: [], city: '', state: '' })).toEqual({
      hours: 'Enter a whole number of hours from 1 to 60.',
    })
  })
})

describe('sectionFailure', () => {
  const refused = (fields) => new ApiError('Check the highlighted fields.', 400, { code: 'VALIDATION_FAILED', fields })

  it('moves a row’s index back past blank rows, which were not sent', () => {
    const draft = { experience: [experienceRow(), role(), experienceRow(), role()] }
    expect(sectionFailure('experience', refused({ 'experience.1.end': 'In the future.', experience: 'Too many.' }), draft)).toEqual({
      fields: { 'experience.3.end': 'In the future.', experience: 'Too many.' },
      message: null,
    })
  })

  it('keys availability, skills and causes errors as the form does', () => {
    expect(
      sectionFailure('availability', refused({ 'availability.hoursPerWeek': 'Hours.', 'location.state': 'State.', 'availability.modes.0': 'Mode.' }), {}),
    ).toEqual({ fields: { hours: 'Hours.', state: 'State.', modes: 'Mode.' }, message: null })
    expect(sectionFailure('skills', refused({ 'skills.2': 'Too long.' }), { languages: [] })).toEqual({
      fields: { skill: 'Too long.' },
      message: null,
    })
    expect(sectionFailure('looking', refused({ 'causes.0': 'Unknown cause.' }), {}).fields).toEqual({ causes: 'Unknown cause.' })
  })

  it('gives a message for errors about other fields, and for other failures', () => {
    expect(sectionFailure('about', refused({ name: 'Enter your name.' }), {})).toEqual({
      fields: {},
      message: 'Some details could not be saved. Check them and try again.',
    })
    const tooLarge = new ApiError('This file is larger than 5 MB. Choose a smaller one.', 413, { code: 'FILE_TOO_LARGE' })
    expect(sectionFailure('cv', tooLarge, {}).message).toBe('This file is larger than 5 MB. Choose a smaller one.')
  })
})

describe('cvProblem', () => {
  it('takes a PDF of up to 5 MB', () => {
    expect(cvProblem({ type: 'application/pdf', size: 5 * 1024 * 1024 })).toBeNull()
    expect(cvProblem({ type: 'application/pdf', size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/)
    expect(cvProblem({ type: 'application/msword', size: 10 })).toBe('Your CV must be a PDF.')
  })
})

describe('previewOf', () => {
  it('lays open drafts over the saved profile, as they would save', () => {
    const experience = {
      experience: [role({ title: 'Teacher', startYear: '2018', endYear: '2021' }), role({ title: ' ', organization: '' }), role({ title: 'Lead', startYear: '2022', current: true })],
    }
    const file = { name: 'cv.pdf', size: 2048 }
    const view = previewOf(PROFILE, {
      basics: { name: '  ', headline: '  Youth   mentor ' },
      experience,
      cv: { file, remove: false },
      links: { links: [{ ...linkRow(), label: 'Site', url: 'ashateaches.in' }, { ...linkRow(), label: 'Bad', url: 'nope' }] },
    })

    expect(view.name).toBe('Asha Rao')
    expect(view.headline).toBe('Youth mentor')
    expect(view.experience.map((item) => item.title)).toEqual(['Lead', 'Teacher'])
    expect(view.cv).toEqual({ name: 'cv.pdf', size: 2048, pending: true })
    expect(view.links).toEqual([{ label: 'Site', url: 'https://ashateaches.in' }])
    expect(view.skills).toBe(PROFILE.skills)
  })

  it('shows a CV about to be removed as gone', () => {
    expect(previewOf({ ...PROFILE, cv: { id: '1', name: 'a.pdf', size: 1 } }, { cv: { file: null, remove: true } }).cv).toBeNull()
  })
})

describe('words', () => {
  it('sorts roles newest first and writes their dates', () => {
    const sorted = newestFirst([
      { title: 'A', start: '2016-06', end: '2018-03' },
      { title: 'B', start: '2021-04', end: null, current: true },
      { title: 'C', start: '2018-06', end: '2021-03' },
    ])
    expect(sorted.map((item) => item.title)).toEqual(['B', 'C', 'A'])
    expect(periodText(sorted[0])).toBe('Apr 2021 – Present')
    expect(periodText(sorted[1])).toBe('Jun 2018 – Mar 2021')
  })

  it('names intents and languages', () => {
    expect(intentNames(['volunteer', 'job'])).toBe('Paid roles and Volunteering')
    expect(languageNames([{ name: 'Marathi', level: 'native' }, { name: 'English', level: 'fluent' }])).toBe(
      'Marathi (native), English (fluent)',
    )
  })
})
