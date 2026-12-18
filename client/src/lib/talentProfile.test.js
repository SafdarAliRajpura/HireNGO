import { describe, expect, it } from 'vitest'
import { requestErrors } from '../data/account.js'
import { onboarding } from '../data/onboarding.js'
import { skillSuggestions } from '../data/skills.js'
import { ApiError } from './api.js'
import {
  EMPTY_DRAFT,
  addSkill,
  draftFrom,
  hoursProblem,
  profileBody,
  saveFailure,
  startingStep,
  suggestedSkills,
  throughStep,
  tidyText,
  toggle,
  validateAvailability,
  withSaved,
} from './talentProfile.js'

const [, , skillsCopy, availabilityCopy] = onboarding.steps

const PROFILE = {
  intents: ['job'],
  causes: ['education'],
  skills: ['Teaching'],
  availability: { hoursPerWeek: 8, modes: ['remote'] },
  location: { city: 'Pune', state: 'Maharashtra' },
  completeness: 30,
  onboarded: false,
}

const DRAFT = {
  intents: ['job'],
  causes: ['education'],
  skills: ['Teaching'],
  hours: '8',
  modes: ['remote'],
  city: 'Pune',
  state: 'Maharashtra',
}

describe('draftFrom and profileBody', () => {
  it('flattens a profile from the API into the form', () => {
    expect(draftFrom(PROFILE)).toEqual(DRAFT)
  })

  it('starts empty without a profile, and with no hours as an empty field', () => {
    expect(draftFrom(null)).toEqual(EMPTY_DRAFT)
    expect(draftFrom({ ...PROFILE, availability: { hoursPerWeek: null, modes: [] } })).toMatchObject({ hours: '' })
  })

  it('turns the form back into the PUT body', () => {
    expect(profileBody(DRAFT)).toEqual({
      intents: ['job'],
      causes: ['education'],
      skills: ['Teaching'],
      availability: { hoursPerWeek: 8, modes: ['remote'] },
      location: { city: 'Pune', state: 'Maharashtra' },
    })
  })

  it('sends no hours as null, trims the city and adds onboarded only when finishing', () => {
    const body = profileBody({ ...DRAFT, hours: ' ', city: '  Pune ' }, { onboarded: true })
    expect(body.availability.hoursPerWeek).toBeNull()
    expect(body.location.city).toBe('Pune')
    expect(body.onboarded).toBe(true)
    expect(profileBody(DRAFT)).not.toHaveProperty('onboarded')
  })
})

describe('withSaved', () => {
  it('puts back only the skipped step’s answers', () => {
    const edited = { ...DRAFT, hours: '20', city: 'Delhi', skills: ['Teaching', 'Excel'] }
    expect(withSaved(edited, DRAFT, 'availability')).toEqual({ ...DRAFT, skills: ['Teaching', 'Excel'] })
    expect(withSaved(edited, DRAFT, 'skills')).toEqual({ ...edited, skills: ['Teaching'] })
  })
})

describe('throughStep', () => {
  const later = { ...DRAFT, causes: ['healthcare'], skills: ['Excel'], hours: '70', city: 'Delhi' }

  it('takes the answers after a step from the other draft', () => {
    expect(throughStep(later, DRAFT, 'causes')).toEqual({ ...DRAFT, causes: ['healthcare'] })
    expect(throughStep(later, DRAFT, 'intent')).toEqual(DRAFT)
  })

  it('keeps everything on the last step', () => {
    expect(throughStep(later, DRAFT, 'availability')).toEqual(later)
  })
})

describe('toggle', () => {
  it('adds and removes a value, once', () => {
    expect(toggle(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(toggle(['a', 'b'], 'b', true)).toEqual(['a', 'b'])
    expect(toggle(['a', 'b'], 'a', false)).toEqual(['b'])
  })

  it('keeps a given order', () => {
    expect(toggle(['remote'], 'on-site', true, ['on-site', 'hybrid', 'remote'])).toEqual(['on-site', 'remote'])
  })
})

describe('addSkill', () => {
  it('adds a tidied skill', () => {
    expect(tidyText('  Data   entry ')).toBe('Data entry')
    expect(addSkill(['Teaching'], '  Data   entry ')).toEqual({ skills: ['Teaching', 'Data entry'] })
  })

  it.each([
    ['a blank skill', [], '   ', skillsCopy.errors.blank],
    ['a skill over 50 characters', [], 'x'.repeat(51), skillsCopy.errors.tooLong],
    ['a skill already listed, in any case', ['Teaching'], 'TEACHING', skillsCopy.errors.repeated],
    ['a 31st skill', Array.from({ length: 30 }, (_, i) => `Skill ${i}`), 'Excel', skillsCopy.errors.tooMany],
  ])('refuses %s', (_, skills, value, error) => {
    expect(addSkill(skills, value)).toEqual({ error })
  })
})

describe('suggestedSkills', () => {
  it('puts the chosen causes’ skills first, each once', () => {
    const list = suggestedSkills(['healthcare', 'disaster-relief'], 40)
    expect(list.slice(0, 7)).toEqual([
      'First aid',
      'Nursing',
      'Public health',
      'Counselling',
      'Logistics',
      'Relief distribution',
      'Search and rescue',
    ])
    expect(new Set(list).size).toBe(list.length)
  })

  it('falls back to skills every cause needs, up to the count', () => {
    expect(suggestedSkills([], 3)).toEqual(skillSuggestions.common.slice(0, 3))
  })
})

describe('availability checks', () => {
  it.each(['', ' ', '1', '60', '08'])('accepts %j hours', (value) => {
    expect(hoursProblem(value)).toBeNull()
  })

  it.each(['0', '61', '2.5', '-3', 'ten', '1000'])('refuses %j hours', (value) => {
    expect(hoursProblem(value)).toBe(availabilityCopy.hours.invalid)
  })

  it('refuses a city over 80 characters', () => {
    expect(validateAvailability({ ...DRAFT, city: 'x'.repeat(81) })).toEqual({ city: availabilityCopy.city.tooLong })
    expect(validateAvailability(DRAFT)).toEqual({})
  })
})

describe('saveFailure', () => {
  it('puts the server’s field messages on the form’s fields', () => {
    const error = new ApiError('Some details need fixing.', 400, {
      code: 'VALIDATION_FAILED',
      fields: { 'availability.hoursPerWeek': 'Hours…', 'skills.3': 'Too long', 'location.state': 'Pick a state' },
    })
    expect(saveFailure(error)).toEqual({
      fields: { hours: 'Hours…', skill: 'Too long', state: 'Pick a state' },
      message: null,
    })
  })

  it('gives one message for a refusal about no field on the form', () => {
    const error = new ApiError('Unknown field', 400, { code: 'VALIDATION_FAILED', fields: { headline: 'Unknown field' } })
    expect(saveFailure(error)).toEqual({ fields: {}, message: onboarding.refused })
  })

  it('explains a failed request', () => {
    expect(saveFailure(new ApiError('offline', 0))).toEqual({ fields: {}, message: requestErrors.offline })
    expect(saveFailure(new ApiError('busy', 429))).toEqual({ fields: {}, message: requestErrors.tooMany })
  })
})

describe('startingStep', () => {
  it('opens the step named in the link', () => {
    expect(startingStep('causes')).toBe(1)
    expect(startingStep('availability')).toBe(3)
  })

  it('opens the first step for no step or an unknown one', () => {
    expect(startingStep(null)).toBe(0)
    expect(startingStep('photo')).toBe(0)
  })
})
