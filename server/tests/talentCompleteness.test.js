// The completeness meter (docs/MVP_SPEC.md, A3).
import { describe, expect, it } from 'vitest'
import { completenessChecklist, talentCompleteness } from '../src/rules/talentCompleteness.js'

const full = {
  headline: 'Teacher and data volunteer',
  location: { city: 'Pune' },
  skills: ['Teaching', 'Excel', 'Hindi'],
  causes: ['education'],
  experience: [{ title: 'Teacher' }],
  cv: { key: 'cv.pdf' },
}

describe('talentCompleteness', () => {
  it('gives 0 to an empty profile without a name', () => {
    expect(talentCompleteness({ name: '', profile: {} })).toBe(0)
    expect(talentCompleteness({ name: '  ' })).toBe(0)
  })

  it('gives 10 for the name alone', () => {
    expect(talentCompleteness({ name: 'Asha Rao', profile: {} })).toBe(10)
  })

  it('adds up to 100 for a full profile', () => {
    expect(talentCompleteness({ name: 'Asha Rao', profile: full })).toBe(100)
  })

  it('reaches 50 with what onboarding asks for', () => {
    const onboarding = { location: { city: 'Pune', state: 'Maharashtra' }, skills: ['a', 'b', 'c'], causes: ['education'] }
    expect(talentCompleteness({ name: 'Asha Rao', profile: onboarding })).toBe(50)
  })

  it.each([
    ['headline', { headline: '  ' }, 15],
    ['city', { location: { city: '' } }, 10],
    ['skills, with only two', { skills: ['Teaching', 'Excel'] }, 20],
    ['causes', { causes: [] }, 10],
    ['experience or education', { experience: [], education: [] }, 15],
    ['CV', { cv: null }, 20],
  ])('takes away the points for %s', (_, change, points) => {
    expect(talentCompleteness({ name: 'Asha Rao', profile: { ...full, ...change } })).toBe(100 - points)
  })

  it('lists each item with its points in the order the profile card suggests them', () => {
    const list = completenessChecklist({ name: 'Asha Rao', profile: { causes: ['education'] } })
    expect(list.map(({ item }) => item)).toEqual(['name', 'causes', 'skills', 'city', 'headline', 'background', 'cv'])
    expect(list.reduce((sum, { points }) => sum + points, 0)).toBe(100)
    expect(list.filter(({ done }) => done).map(({ item }) => item)).toEqual(['name', 'causes'])
    expect(list.find(({ done }) => !done).item).toBe('skills')
  })

  it('counts education when there is no experience', () => {
    const profile = { ...full, experience: [], education: [{ institution: 'Pune University' }] }
    expect(talentCompleteness({ name: 'Asha Rao', profile })).toBe(100)
  })
})
